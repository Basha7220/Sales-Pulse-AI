let io = null;

function initSocket(socketIO) {
  io = socketIO;
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);
    socket.on('join:room', (room) => socket.join(room));
    socket.on('disconnect', () => console.log(`Socket disconnected: ${socket.id}`));
  });
}

function getIO() {
  return io;
}

module.exports = { initSocket, getIO };
