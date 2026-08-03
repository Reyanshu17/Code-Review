const express = require('express');
const Snippet = require('../models/Snippet');
const Comment = require('../models/Comment');

const router = express.Router();

// Get all snippets (public)
router.get('/', async (req, res) => {
  try {
    const { tag, language, search } = req.query;
    let query = { isPublic: true };
    if (tag) query.tags = tag;
    if (language) query.language = language;
    if (search) query.title = { $regex: search, $options: 'i' };

    const snippets = await Snippet.find(query)
      .populate('author', 'username')
      .sort({ createdAt: -1 });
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
    const comments = await Comment.find({ snippetId: req.params.id })
      .populate('author', 'username')
      .populate('replies.author', 'username');
    res.json({ snippet, comments });
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Create snippet
router.post('/', async (req, res) => {
  try {
    const { title, code, language, authorId, isPublic, tags } = req.body;
    const newSnippet = new Snippet({
      title, code, language,
      author: authorId || null,
      isPublic: isPublic !== undefined ? isPublic : true,
      tags: tags || [],
      versions: [{ code, savedBy: authorId || null }],
    });
    const snippet = await newSnippet.save();
    res.json(snippet);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Update snippet code (saves version)
router.put('/:id', async (req, res) => {
  try {
    const { code, title, isPublic, tags, authorId } = req.body;
    const snippet = await Snippet.findById(req.params.id);
    if (!snippet) return res.status(404).json({ msg: 'Not found' });

    if (code) {
      snippet.versions.push({ code: snippet.code, savedBy: authorId || null });
      snippet.code = code;
    }
    if (title) snippet.title = title;
    if (isPublic !== undefined) snippet.isPublic = isPublic;
    if (tags) snippet.tags = tags;

    await snippet.save();
    res.json(snippet);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Fork a snippet
router.post('/:id/fork', async (req, res) => {
  try {
    const { authorId } = req.body;
    const original = await Snippet.findById(req.params.id);
    if (!original) return res.status(404).json({ msg: 'Not found' });

    const forked = new Snippet({
      title: `Fork of ${original.title}`,
      code: original.code,
      language: original.language,
      author: authorId || null,
      forkedFrom: original._id,
      isPublic: true,
      tags: [...original.tags],
      versions: [{ code: original.code, savedBy: authorId || null }],
    });
    await forked.save();
    original.forkCount = (original.forkCount || 0) + 1;
    await original.save();
    res.json(forked);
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
      author: authorId || null,
    });
    const comment = await newComment.save();
    await comment.populate('author', 'username');
    res.json(comment);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Resolve / unresolve comment
router.patch('/:snippetId/comments/:commentId/resolve', async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) return res.status(404).json({ msg: 'Comment not found' });
    comment.resolved = !comment.resolved;
    await comment.save();
    res.json(comment);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Add reply to comment
router.post('/:snippetId/comments/:commentId/replies', async (req, res) => {
  try {
    const { text, authorId } = req.body;
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) return res.status(404).json({ msg: 'Comment not found' });
    comment.replies.push({ text, author: authorId || null });
    await comment.save();
    await comment.populate('replies.author', 'username');
    res.json(comment);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Add reaction to comment
router.post('/:snippetId/comments/:commentId/react', async (req, res) => {
  try {
    const { emoji, userId } = req.body;
    const allowed = ['👍', '❤️', '🔥', '🤔'];
    if (!allowed.includes(emoji)) return res.status(400).json({ msg: 'Invalid emoji' });
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) return res.status(404).json({ msg: 'Not found' });
    const arr = comment.reactions[emoji] || [];
    const idx = arr.findIndex(id => id.toString() === userId);
    if (idx === -1) arr.push(userId);
    else arr.splice(idx, 1); // toggle off
    comment.reactions[emoji] = arr;
    comment.markModified('reactions');
    await comment.save();
    res.json(comment);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Get version history
router.get('/:id/versions', async (req, res) => {
  try {
    const snippet = await Snippet.findById(req.params.id).populate('versions.savedBy', 'username');
    if (!snippet) return res.status(404).json({ msg: 'Not found' });
    res.json(snippet.versions);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

module.exports = router;
