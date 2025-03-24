import io from 'socket.io-client';
import { toast } from 'react-toastify';

let socket = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_DELAY = 3000;

const onlineUsers = new Set();

export const initSocket = () => {
  const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';
  const token = localStorage.getItem('token');
  
  if (socket && socket.connected) return socket;
  
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  
  socket = io(SOCKET_URL, {
    auth: {
      token
    },
    reconnection: true,
    reconnectionAttempts: MAX_RECONNECT_ATTEMPTS,
    reconnectionDelay: RECONNECT_DELAY,
    timeout: 10000
  });
  
  socket.on('connect', () => {
    console.log('Connected to chat server');
    reconnectAttempts = 0;
    
    const userId = localStorage.getItem('userId');
    if (userId) {
      socket.emit('userOnline', userId);
    }
  });
  
  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error);
    handleReconnect();
  });
  
  socket.on('disconnect', (reason) => {
    console.log(`Disconnected: ${reason}`);
    if (reason === 'io server disconnect') {
      setTimeout(() => {
        socket.connect();
      }, RECONNECT_DELAY);
    }
  });
  
  socket.on('error', (error) => {
    console.error('Socket error:', error);
    toast.error('Connection error. Trying to reconnect...');
  });
  

  socket.on('userOnline', (userId) => {
    onlineUsers.add(userId);
  });
  
  socket.on('userOffline', (userId) => {
    onlineUsers.delete(userId);
  });
  
  socket.on('onlineUsers', (users) => {
    onlineUsers.clear();
    users.forEach(userId => onlineUsers.add(userId));
  });
  
  return socket;
};

const handleReconnect = () => {
  reconnectAttempts++;
  
  if (reconnectAttempts <= MAX_RECONNECT_ATTEMPTS) {
    console.log(`Attempting to reconnect (${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})...`);
    setTimeout(() => {
      socket.connect();
    }, RECONNECT_DELAY);
  } else {
    console.error('Max reconnection attempts reached');
    toast.error('Unable to connect to chat server. Please refresh the page.');
  }
};

export const getSocket = () => {
  if (!socket || !socket.connected) {
    return initSocket();
  }
  return socket;
};

export const isSocketConnected = () => {
  return socket && socket.connected;
};

export const joinChatRoom = (chatId) => {
  const socketInstance = getSocket();
  socketInstance.emit('joinChat', chatId);
};

export const leaveChatRoom = (chatId) => {
  const socketInstance = getSocket();
  socketInstance.emit('leaveChat', chatId);
};

export const sendMessage = (messageData) => {
  const socketInstance = getSocket();
  socketInstance.emit('sendMessage', messageData);
};

export const emitTyping = (chatId, userId) => {
  const socketInstance = getSocket();
  socketInstance.emit('typing', { chatId, userId });
};

export const emitStoppedTyping = (chatId, userId) => {
  const socketInstance = getSocket();
  socketInstance.emit('stopTyping', { chatId, userId });
};

export const isUserOnline = (userId) => {
  return onlineUsers.has(userId);
};

export const getOnlineUsers = () => {
  return Array.from(onlineUsers);
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

let heartbeatInterval = null;

export const startHeartbeat = () => {
  if (heartbeatInterval) clearInterval(heartbeatInterval);
  
  heartbeatInterval = setInterval(() => {
    if (socket && socket.connected) {
      socket.emit('heartbeat');
    }
  }, 30000);
};

export const stopHeartbeat = () => {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval);
    heartbeatInterval = null;
  }
};

export const initSocketWithHeartbeat = () => {
  const socketInstance = initSocket();
  startHeartbeat();
  return socketInstance;
};