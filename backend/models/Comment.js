const mongoose = require('mongoose');

const ReplySchema = new mongoose.Schema({
  text: { type: String, required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  isAi: { type: Boolean, default: false },
}, { timestamps: true });

const CommentSchema = new mongoose.Schema({
  snippetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Snippet', required: true },
  lineNumber: { type: Number, required: true },
  text: { type: String, required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  isAi: { type: Boolean, default: false },
  resolved: { type: Boolean, default: false },
  reactions: {
    '👍': [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    '❤️': [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    '🔥': [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    '🤔': [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  replies: [ReplySchema],
}, { timestamps: true });

module.exports = mongoose.model('Comment', CommentSchema);
