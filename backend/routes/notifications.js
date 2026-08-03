const express = require('express');
const Notification = require('../models/Notification');

const router = express.Router();

// Get notifications for a user
router.get('/:userId', async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.params.userId })
      .populate('actor', 'username')
      .sort({ createdAt: -1 })
      .limit(30);
    const unreadCount = await Notification.countDocuments({ userId: req.params.userId, read: false });
    res.json({ notifications, unreadCount });
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Mark all as read
router.patch('/:userId/read-all', async (req, res) => {
  try {
    await Notification.updateMany({ userId: req.params.userId }, { read: true });
    res.json({ msg: 'All read' });
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Create notification (internal helper also exported)
router.post('/', async (req, res) => {
  try {
    const { userId, type, message, link, actorId } = req.body;
    const notif = new Notification({ userId, type, message, link, actor: actorId || null });
    await notif.save();
    res.json(notif);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

module.exports = router;
