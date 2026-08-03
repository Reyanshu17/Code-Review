const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { 
    type: String, 
    enum: ['new_comment', 'mention', 'ai_done', 'fork', 'reply', 'reaction'],
    required: true 
  },
  message: { type: String, required: true },
  link: { type: String }, // e.g. /snippet/:id
  read: { type: Boolean, default: false },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // who triggered it
}, { timestamps: true });

module.exports = mongoose.model('Notification', NotificationSchema);
