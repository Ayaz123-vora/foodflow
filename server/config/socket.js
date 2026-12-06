const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');

let ioInstance = null;

function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (
          !origin ||
          origin === process.env.CLIENT_URL ||
          /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)
        ) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by Socket CORS'));
      },
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Authentication token required'));
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('_id role name isActive');
      if (!user || !user.isActive) {
        return next(new Error('User not found or inactive'));
      }
      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid socket token'));
    }
  });

  ioInstance.on('connection', async (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);

    if (socket.user.role === 'restaurant') {
      const restaurant = await Restaurant.findOne({ owner: socket.user._id }).select('_id');
      if (restaurant) {
        socket.join(`restaurant:${restaurant._id.toString()}`);
      }
    }

    socket.on('disconnect', () => {
      // cleanup handled automatically by socket.io rooms
    });
  });

  return ioInstance;
}

function getIO() {
  return ioInstance;
}

function emitToUser(userId, event, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
}

function emitToRestaurant(restaurantId, event, payload) {
  if (!ioInstance || !restaurantId) return;
  ioInstance.to(`restaurant:${restaurantId.toString()}`).emit(event, payload);
}

module.exports = {
  initSocket,
  getIO,
  emitToUser,
  emitToRestaurant,
};
