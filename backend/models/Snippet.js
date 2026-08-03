const mongoose = require('mongoose');

const VersionSchema = new mongoose.Schema({
  code: { type: String },
  savedAt: { type: Date, default: Date.now },
  savedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
});

const SnippetSchema = new mongoose.Schema({
  title: { type: String, required: true },
  code: { type: String, required: true },
  language: { type: String, default: 'javascript' },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isPublic: { type: Boolean, default: true },
  tags: [{ type: String }],
  forkedFrom: { type: mongoose.Schema.Types.ObjectId, ref: 'Snippet', default: null },
  forkCount: { type: Number, default: 0 },
  qualityScore: { type: Number, default: null },
  qualityBreakdown: {
    readability: Number,
    performance: Number,
    security: Number,
    bestPractices: Number,
  },
  versions: [VersionSchema],
}, { timestamps: true });

module.exports = mongoose.model('Snippet', SnippetSchema);
