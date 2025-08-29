const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Serve index.html at root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Store room information
const rooms = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Handle joining a room
  socket.on('join-room', (data) => {
    const { roomId, userName } = data;
    
    // Initialize room if it doesn't exist
    if (!rooms.has(roomId)) {
      rooms.set(roomId, new Set());
    }

    // Check room capacity (max 10 users)
    if (rooms.get(roomId).size >= 10) {
      socket.emit('room-full', { message: 'Room is full (maximum 10 participants)' });
      return;
    }
    
    // Leave any previous rooms
    Array.from(socket.rooms).forEach(room => {
      if (room !== socket.id) {
        socket.leave(room);
      }
    });

    // Join the new room
    socket.join(roomId);
    socket.userName = userName;
    socket.roomId = roomId;

    // Add user to room
    rooms.get(roomId).add({
      id: socket.id,
      name: userName
    });

    console.log(`${userName} joined room ${roomId} (${rooms.get(roomId).size}/10 participants)`);

    // Notify others in the room
    socket.to(roomId).emit('user-joined', {
      userId: socket.id,
      userName: userName
    });

    // Send current users in room to the new user
    const usersInRoom = Array.from(rooms.get(roomId));
    socket.emit('room-users', usersInRoom.filter(user => user.id !== socket.id));
    
    // Send updated user list to all users in room
    io.to(roomId).emit('update-members', Array.from(rooms.get(roomId)));
  });

  // Handle chat messages
  socket.on('chat-message', (data) => {
    const { message } = data;
    const chatData = {
      message: message,
      userName: socket.userName,
      userId: socket.id,
      timestamp: new Date().toISOString()
    };
    
    // Send message to all users in the room
    io.to(socket.roomId).emit('chat-message', chatData);
  });

  // Handle WebRTC signaling
  socket.on('offer', (data) => {
    socket.to(data.target).emit('offer', {
      offer: data.offer,
      caller: socket.id,
      callerName: socket.userName
    });
  });

  socket.on('answer', (data) => {
    socket.to(data.target).emit('answer', {
      answer: data.answer,
      answerer: socket.id
    });
  });

  socket.on('ice-candidate', (data) => {
    socket.to(data.target).emit('ice-candidate', {
      candidate: data.candidate,
      sender: socket.id
    });
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    
    if (socket.roomId && rooms.has(socket.roomId)) {
      const roomUsers = rooms.get(socket.roomId);
      
      // Remove user from room
      for (let user of roomUsers) {
        if (user.id === socket.id) {
          roomUsers.delete(user);
          break;
        }
      }

      // Clean up empty rooms
      if (roomUsers.size === 0) {
        rooms.delete(socket.roomId);
      }

      // Notify others in the room
      socket.to(socket.roomId).emit('user-left', {
        userId: socket.id,
        userName: socket.userName
      });
      
      // Send updated member list to remaining users
      io.to(socket.roomId).emit('update-members', Array.from(roomUsers));
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} in your browser`);
});
