import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:47293';

class SocketService {
  constructor() {
    this.socket = null;
  }

  connect() {
    if (this.socket?.connected || this.socket?.active) {
      return this.socket;
    }
    this.socket = io(SOCKET_URL, {
      autoConnect: true,
    });
    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
    }
  }

  joinSession(sessionId) {
    if (this.socket) {
      this.socket.emit('join:session', sessionId);
    }
  }

  leaveSession(sessionId) {
    if (this.socket) {
      this.socket.emit('leave:session', sessionId);
    }
  }

  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }

  emit(event, data) {
    if (this.socket) {
      this.socket.emit(event, data);
    }
  }
}

export default new SocketService();
