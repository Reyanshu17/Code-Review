const express = require('express');
const Snippet = require('../models/Snippet');
const Comment = require('../models/Comment');

const router = express.Router();

// Get all snippets
router.get('/', async (req, res) => {
  try {
    const snippets = await Snippet.find().populate('author', 'username').sort({ createdAt: -1 });
    res.json(snippets);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Get single snippet with comments
router.get('/:id', async (req, res) => {
  try {
    const snippet = await Snippet.findById(req.params.id).populate('author', 'username');
    if (!snippet) return res.status(404).json({ msg: 'Snippet not found' });
    
    const comments = await Comment.find({ snippetId: req.params.id }).populate('author', 'username');
    res.json({ snippet, comments });
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Create snippet
router.post('/', async (req, res) => {
  try {
    const { title, code, language, authorId } = req.body;
    const newSnippet = new Snippet({
      title,
      code,
      language,
      author: authorId || null
    });
    const snippet = await newSnippet.save();
    res.json(snippet);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Create comment on snippet
router.post('/:id/comments', async (req, res) => {
  try {
    const { lineNumber, text, authorId } = req.body;
    const newComment = new Comment({
      snippetId: req.params.id,
      lineNumber,
      text,
      author: authorId || null
    });
    const comment = await newComment.save();
    await comment.populate('author', 'username');
    res.json(comment);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

module.exports = router;
