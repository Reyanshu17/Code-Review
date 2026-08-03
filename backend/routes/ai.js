const express = require('express');
const { GoogleGenAI } = require('@google/genai');
const Snippet = require('../models/Snippet');
const Comment = require('../models/Comment');

const router = express.Router();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Full AI review with quality score
router.post('/:snippetId/review', async (req, res) => {
  try {
    const snippet = await Snippet.findById(req.params.snippetId);
    if (!snippet) return res.status(404).json({ msg: 'Snippet not found' });

    const prompt = `
You are an expert code reviewer. Review the following ${snippet.language} code.
Return ONLY a raw JSON object (no markdown, no backticks) with this exact structure:
{
  "qualityScore": <number 0-100>,
  "breakdown": {
    "readability": <number 0-100>,
    "performance": <number 0-100>,
    "security": <number 0-100>,
    "bestPractices": <number 0-100>
  },
  "summary": "<2-3 sentence summary of the code quality>",
  "comments": [
    { "lineNumber": <number>, "text": "<review comment>", "severity": "<info|warning|error>" }
  ]
}

Code to review:
\`\`\`${snippet.language}
${snippet.code}
\`\`\`
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const aiText = response.text;
    let parsed;
    try {
      const jsonMatch = aiText.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : aiText);
    } catch (e) {
      return res.status(500).json({ msg: 'Failed to parse AI response' });
    }

    // Save quality score
    snippet.qualityScore = parsed.qualityScore;
    snippet.qualityBreakdown = parsed.breakdown;
    await snippet.save();

    // Save AI comments
    const savedComments = [];
    for (const c of (parsed.comments || [])) {
      if (c.lineNumber && c.text) {
        const newComment = new Comment({
          snippetId: snippet._id,
          lineNumber: c.lineNumber,
          text: `[${(c.severity || 'info').toUpperCase()}] ${c.text}`,
          isAi: true,
        });
        await newComment.save();
        savedComments.push(newComment);
      }
    }

    res.json({ comments: savedComments, qualityScore: parsed.qualityScore, breakdown: parsed.breakdown, summary: parsed.summary });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

// AI Chat — ask a question about the code
router.post('/:snippetId/chat', async (req, res) => {
  try {
    const { question } = req.body;
    const snippet = await Snippet.findById(req.params.snippetId);
    if (!snippet) return res.status(404).json({ msg: 'Not found' });

    const prompt = `
You are a helpful code assistant. The user has the following ${snippet.language} code:

\`\`\`${snippet.language}
${snippet.code}
\`\`\`

The user asks: "${question}"

Give a clear, concise, and helpful answer in 2-4 sentences. Use simple language. If showing code, keep it brief.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    res.json({ answer: response.text });
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// AI Auto-Fix — suggest a fixed version of the code
router.post('/:snippetId/fix', async (req, res) => {
  try {
    const { issue } = req.body;
    const snippet = await Snippet.findById(req.params.snippetId);
    if (!snippet) return res.status(404).json({ msg: 'Not found' });

    const prompt = `
You are an expert code fixer. Fix the following ${snippet.language} code.
${issue ? `Specifically address: ${issue}` : 'Fix any bugs, improve readability, and apply best practices.'}

Return ONLY a raw JSON object:
{ "fixedCode": "<the complete fixed code as a string>", "explanation": "<what was changed and why>" }

Original code:
\`\`\`${snippet.language}
${snippet.code}
\`\`\`
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const aiText = response.text;
    let parsed;
    try {
      const jsonMatch = aiText.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : aiText);
    } catch (e) {
      return res.status(500).json({ msg: 'Could not parse fix' });
    }

    res.json(parsed);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// AI Explain — explain a specific line
router.post('/:snippetId/explain', async (req, res) => {
  try {
    const { lineNumber } = req.body;
    const snippet = await Snippet.findById(req.params.snippetId);
    if (!snippet) return res.status(404).json({ msg: 'Not found' });

    const lines = snippet.code.split('\n');
    const line = lines[lineNumber - 1];
    if (!line) return res.status(400).json({ msg: 'Line not found' });

    const prompt = `
Explain line ${lineNumber} of this ${snippet.language} code in plain English (max 3 sentences, no jargon):
Line: \`${line}\`

Context (surrounding code):
\`\`\`${snippet.language}
${lines.slice(Math.max(0, lineNumber - 4), lineNumber + 3).join('\n')}
\`\`\`
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    res.json({ explanation: response.text, line, lineNumber });
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

module.exports = router;
