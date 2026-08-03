require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // For development
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-code-review')
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// Socket.io for Real-Time Collaboration
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  socket.on('join_snippet', (snippetId) => {
    socket.join(snippetId);
    console.log(`User ${socket.id} joined snippet ${snippetId}`);
  });

  socket.on('new_comment', (data) => {
    // Broadcast the new comment to everyone else viewing the same snippet
    socket.to(data.snippetId).emit('receive_comment', data);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Mount routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/snippets', require('./routes/snippets'));
app.use('/api/ai', require('./routes/ai'));

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
