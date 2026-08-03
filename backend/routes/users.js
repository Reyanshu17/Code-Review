const express = require('express');
const User = require('../models/User');
const Snippet = require('../models/Snippet');
const Comment = require('../models/Comment');

const router = express.Router();

// Get user profile with stats
router.get('/:username', async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username }).select('-password');
    if (!user) return res.status(404).json({ msg: 'User not found' });

    const snippets = await Snippet.find({ author: user._id, isPublic: true })
      .sort({ createdAt: -1 })
      .limit(20);

    const totalComments = await Comment.countDocuments({ author: user._id });
    const avgQuality = snippets.reduce((sum, s) => sum + (s.qualityScore || 0), 0) /
      (snippets.filter(s => s.qualityScore).length || 1);

    const langStats = snippets.reduce((acc, s) => {
      acc[s.language] = (acc[s.language] || 0) + 1;
      return acc;
    }, {});

    res.json({
      user,
      stats: {
        totalSnippets: snippets.length,
        totalComments,
        avgQualityScore: Math.round(avgQuality),
        languageBreakdown: langStats,
      },
      snippets,
    });
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

module.exports = router;
