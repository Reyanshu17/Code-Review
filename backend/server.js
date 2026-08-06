require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST', 'PATCH', 'PUT'] }
});

app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-code-review')
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// ── Socket.io ──────────────────────────────────────────────────────────────────
const snippetRooms = {}; // snippetId => Map<socketId, { username, color, cursor }>

const COLORS = ['#38bdf8', '#818cf8', '#4ade80', '#f87171', '#fbbf24', '#f472b6'];

io.on('connection', (socket) => {
  let currentRoom = null;
  let userInfo = null;

  socket.on('join_snippet', ({ snippetId, username }) => {
    currentRoom = snippetId;
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    userInfo = { username: username || 'Anonymous', color, socketId: socket.id };

    socket.join(snippetId);
    if (!snippetRooms[snippetId]) snippetRooms[snippetId] = new Map();
    snippetRooms[snippetId].set(socket.id, userInfo);

    // Tell everyone in the room about new user
    io.in(snippetId).emit('room_users', Array.from(snippetRooms[snippetId].values()));
  });

  // Collaborative typing broadcast (lightweight Yjs-like sync via socket)
  socket.on('code_change', ({ snippetId, code, cursorLine }) => {
    socket.to(snippetId).emit('receive_code_change', { code, cursorLine, user: userInfo });
  });

  // Cursor position broadcast
  socket.on('cursor_move', ({ snippetId, line, column }) => {
    socket.to(snippetId).emit('receive_cursor', { line, column, user: userInfo });
  });

  // New comment broadcast
  socket.on('new_comment', (data) => {
    socket.to(data.snippetId).emit('receive_comment', data);
  });

  // Comment resolved broadcast
  socket.on('comment_resolved', (data) => {
    socket.to(data.snippetId).emit('receive_resolve', data);
  });

  // Reaction broadcast
  socket.on('comment_reaction', (data) => {
    socket.to(data.snippetId).emit('receive_reaction', data);
  });

  // Notification push
  socket.on('notify_user', (data) => {
    io.emit(`notification_${data.userId}`, data);
  });

  socket.on('disconnect', () => {
    if (currentRoom && snippetRooms[currentRoom]) {
      snippetRooms[currentRoom].delete(socket.id);
      io.in(currentRoom).emit('room_users', Array.from(snippetRooms[currentRoom].values()));
      if (snippetRooms[currentRoom].size === 0) delete snippetRooms[currentRoom];
    }
  });
});

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth', require('./routes/auth'));
app.use('/api/snippets', require('./routes/snippets'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/users', require('./routes/users'));
app.use('/api/notifications', require('./routes/notifications'));

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
