const express = require('express');
const { GoogleGenAI } = require('@google/genai');
const Snippet = require('../models/Snippet');
const Comment = require('../models/Comment');

const router = express.Router();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

router.post('/:snippetId/review', async (req, res) => {
  try {
    const snippet = await Snippet.findById(req.params.snippetId);
    if (!snippet) return res.status(404).json({ msg: 'Snippet not found' });

    const prompt = `
      Please review the following ${snippet.language} code. 
      Return your review as a JSON array of objects, where each object has "lineNumber" (integer) and "text" (string with your review comment).
      Do not return markdown, just the raw JSON array.
      If the code looks good, you can just return an empty array [].
      
      Code:
      ${snippet.code}
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const aiText = response.text;
    
    // Attempt to parse JSON from AI response
    let reviewComments = [];
    try {
      // Find json block if it wrapped in markdown
      const jsonMatch = aiText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        reviewComments = JSON.parse(jsonMatch[0]);
      } else {
        reviewComments = JSON.parse(aiText);
      }
    } catch (e) {
      console.error("Failed to parse AI response as JSON", aiText);
      return res.status(500).json({ msg: 'Failed to generate review' });
    }

    // Save AI comments to DB
    const savedComments = [];
    for (const comment of reviewComments) {
      if (comment.lineNumber && comment.text) {
        const newComment = new Comment({
          snippetId: snippet._id,
          lineNumber: comment.lineNumber,
          text: comment.text,
          isAi: true
        });
        await newComment.save();
        savedComments.push(newComment);
      }
    }

    res.json(savedComments);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
