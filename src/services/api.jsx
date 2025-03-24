import { toast } from 'react-toastify';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const apiRequest = async (endpoint, method = 'GET', body = null, contentType = 'application/json') => {
  const token = localStorage.getItem('token');
  
  const headers = {
    'Authorization': token ? `Bearer ${token}` : '',
  };
  
  if (contentType) {
    headers['Content-Type'] = contentType;
  }
  
  const config = {
    method,
    headers,
    credentials: 'include' 
  };
  
  if (body) {
    if (contentType === 'application/json') {
      config.body = JSON.stringify(body);
    } else {
      config.body = body; 
    }
  }
  
  try {
    const response = await fetch(`${API_URL}${endpoint}`, config);
    
    if (response.status === 429) {
      toast.error('Too many requests. Please try again later.');
      throw new Error('Rate limit exceeded');
    }
    
    if (response.status === 401) {
      if (token) {
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
      throw new Error('Authentication failed');
    }
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw {
        status: response.status,
        message: errorData.message || `API request failed: ${response.status}`,
        errors: errorData.errors
      };
    }
    
    const data = await response.json();
    return { data, status: response.status };
  } catch (error) {
    console.error('API request error:', error);
    
    throw {
      status: error.status || 500,
      message: error.message || 'Network error. Please check your connection.',
      errors: error.errors || {}
    };
  }
};


export const getUserProfile = () => 
  apiRequest('/user/profile');

export const updateUserProfile = (userData) => {
  if (userData instanceof FormData) {
    return apiRequest('/user/profile', 'PATCH', userData, null);
  }
  return apiRequest('/user/profile', 'PATCH', userData);
};

export const getUserChats = (userId) => 
  apiRequest(`/user/${userId}/chats`);

export const searchUsers = (query) => 
  apiRequest(`/user/search?q=${encodeURIComponent(query)}`);

export const getChatMessages = (chatId, page = 1, limit = 50) => 
  apiRequest(`/chat/${chatId}/messages?page=${page}&limit=${limit}`);

export const sendChatMessage = (chatId, content, sender, tempId = null) => 
  apiRequest(`/chat/${chatId}/message`, 'POST', { 
    content, 
    sender, 
    chatId,
    tempId 
  });

export const deleteMessage = (messageId) => 
  apiRequest(`/message/${messageId}`, 'DELETE');

export const editMessage = (messageId, content) => 
  apiRequest(`/message/${messageId}`, 'PATCH', { content });

export const createNewChat = (userId, targetUserId) => 
  apiRequest('/chat', 'POST', { userId, targetUserId });

export const joinExistingChat = (userId, chatId) => 
  apiRequest('/chat/join', 'POST', { userId, chatId });

export const leaveChat = (userId, chatId) => 
  apiRequest('/chat/leave', 'POST', { userId, chatId });

export const markChatAsRead = (chatId, userId) => 
  apiRequest(`/chat/${chatId}/read`, 'POST', { userId });

export const uploadFile = (file, type = 'attachment') => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('type', type);
  
  return apiRequest('/upload', 'POST', formData, null);
};

export const handleApiError = (error, defaultMessage = 'An error occurred') => {
  if (error.errors && Object.keys(error.errors).length > 0) {
    const firstError = Object.values(error.errors)[0];
    return firstError;
  }
  
  return error.message || defaultMessage;
};