import React, { useState, useEffect, useRef, useCallback } from 'react';
import './App.css';
import * as apiService from './services/api';
import * as socketService from './services/socketService';
import ChatList from './components/ChatList';
import ChatHeader from './components/ChatHeader';
import MessageList from './components/MessageList';
import MessageInput from './components/MessageInput';
import ErrorBoundary from './components/ErrorBoundary';
import LoadingSpinner from './components/LoadingSpinner';

const ChatApp = () => {
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [activeChats, setActiveChats] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [typing, setTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});

  const [isAuthenticated] = useState(true);
  const [currentUser] = useState({
    _id: 'test-user-123',
    name: 'Test User',
    rank: '2109',
    avatar: null
  });

  const logout = () => {
    console.log('Logout clicked');
  };
  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated) return;

    socketRef.current = socketService.initSocket();

    socketRef.current.on('welcome', (message) => {
      console.log(message);
    });

    socketRef.current.on('newMessage', handleNewMessage);
    socketRef.current.on('userTyping', handleUserTyping);
    socketRef.current.on('userStoppedTyping', handleUserStoppedTyping);
    socketRef.current.on('error', (error) => {
      console.error('Socket error:', error);
      setError('Connection error. Trying to reconnect...');
    });

    loadUserData();

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      socketService.disconnectSocket();
    };
  }, [isAuthenticated]);

  const handleNewMessage = useCallback((data) => {
    if (data.chatId === currentChatId) {
      setMessages(prevMessages => {
        const messageExists = prevMessages.some(msg =>
          (msg._id === data._id) || (msg._id.startsWith('temp-') && msg.tempId === data.tempId)
        );

        if (messageExists) {
          return prevMessages.map(msg =>
            (msg._id === data._id || (msg._id.startsWith('temp-') && msg.tempId === data.tempId))
              ? {
                _id: data._id,
                content: data.content,
                sender: data.sender,
                chatId: data.chatId,
                createdAt: data.createdAt,
                status: 'sent'
              }
              : msg
          );
        } else {
          return [...prevMessages, {
            _id: data._id,
            content: data.content,
            sender: data.sender,
            chatId: data.chatId,
            createdAt: data.createdAt || new Date().toISOString(),
            status: 'received'
          }];
        }
      });

      if (data.sender !== currentUser._id) {
        setTypingUsers(prev => {
          const updated = { ...prev };
          delete updated[data.sender];
          return updated;
        });
      }
    }

    updateChatWithLatestMessage(data);
  }, [currentChatId, currentUser]);

  const handleUserTyping = useCallback((data) => {
    if (data.chatId === currentChatId && data.userId !== currentUser._id) {
      setTypingUsers(prev => ({
        ...prev,
        [data.userId]: true
      }));
    }
  }, [currentChatId, currentUser]);

  const handleUserStoppedTyping = useCallback((data) => {
    if (data.chatId === currentChatId && data.userId !== currentUser._id) {
      setTypingUsers(prev => {
        const updated = { ...prev };
        delete updated[data.userId];
        return updated;
      });
    }
  }, [currentChatId, currentUser]);

  const updateChatWithLatestMessage = useCallback((messageData) => {
    setActiveChats(prevChats =>
      prevChats.map(chat =>
        chat._id === messageData.chatId
          ? {
            ...chat,
            lastMessage: {
              content: messageData.content,
              createdAt: messageData.createdAt,
              sender: messageData.sender
            },
            unreadCount: chat._id !== currentChatId && messageData.sender !== currentUser._id
              ? (chat.unreadCount || 0) + 1
              : chat.unreadCount || 0
          }
          : chat
      ).sort((a, b) => {
        const aTime = a.lastMessage?.createdAt ? new Date(a.lastMessage.createdAt) : new Date(0);
        const bTime = b.lastMessage?.createdAt ? new Date(b.lastMessage.createdAt) : new Date(0);
        return bTime - aTime;
      })
    );
  }, [currentChatId, currentUser]);

  const loadUserData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const chatsResponse = await apiService.getUserChats(currentUser._id);
      const chats = chatsResponse.data || [];

      setActiveChats(chats.sort((a, b) => {
        const aTime = a.lastMessage?.createdAt ? new Date(a.lastMessage.createdAt) : new Date(0);
        const bTime = b.lastMessage?.createdAt ? new Date(b.lastMessage.createdAt) : new Date(0);
        return bTime - aTime;
      }));

      if (chats.length > 0 && !currentChatId) {
        setCurrentChatId(chats[0]._id);
      }

      setIsLoading(false);
    } catch (error) {
      console.error('Error loading user data:', error);
      setError('Failed to load your chats. Please try again later.');
      setIsLoading(false);

      if (error.status === 401) {
        logout();
      }
    }
  };

  useEffect(() => {
    if (currentChatId) {
      loadChatMessages(currentChatId);
      socketService.joinChatRoom(currentChatId);

      markChatAsRead(currentChatId);
    }
  }, [currentChatId]);

  const loadChatMessages = async (chatId) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.getChatMessages(chatId);
      setMessages(response.data || []);

      setIsLoading(false);
    } catch (error) {
      console.error('Error loading messages:', error);
      setError('Failed to load messages. Please try again.');
      setIsLoading(false);
    }
  };

  const markChatAsRead = async (chatId) => {
    try {
      await apiService.markChatAsRead(chatId, currentUser._id);

      setActiveChats(prevChats =>
        prevChats.map(chat =>
          chat._id === chatId
            ? { ...chat, unreadCount: 0 }
            : chat
        )
      );
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleInputChange = (e) => {
    setMessageInput(e.target.value);

    if (!typing && e.target.value.trim() !== '') {
      setTyping(true);
      socketService.emitTyping(currentChatId, currentUser._id);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      if (typing) {
        setTyping(false);
        socketService.emitStoppedTyping(currentChatId, currentUser._id);
      }
    }, 1000);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (messageInput.trim() === '' || !currentChatId) return;

    try {
      const tempId = Date.now().toString();
      const newMessage = {
        content: messageInput,
        sender: currentUser._id,
        chatId: currentChatId,
        _id: `temp-${tempId}`,
        tempId,
        createdAt: new Date().toISOString(),
        status: 'sending'
      };

      setMessages(prevMessages => [...prevMessages, newMessage]);
      setMessageInput('');

      setTyping(false);
      socketService.emitStoppedTyping(currentChatId, currentUser._id);

      socketService.sendMessage({
        ...newMessage,
        senderName: currentUser.name
      });

      await apiService.sendChatMessage(
        currentChatId,
        messageInput,
        currentUser._id,
        tempId
      );
    } catch (error) {
      console.error('Error sending message:', error);

      setMessages(prevMessages =>
        prevMessages.map(msg =>
          msg._id.startsWith('temp-') && msg.status === 'sending'
            ? { ...msg, status: 'failed' }
            : msg
        )
      );
    }
  };

  const handleRetry = async (failedMessage) => {
    try {
      setMessages(prevMessages =>
        prevMessages.map(msg =>
          msg._id === failedMessage._id
            ? { ...msg, status: 'sending' }
            : msg
        )
      );

      socketService.sendMessage({
        ...failedMessage,
        senderName: currentUser.name
      });

      await apiService.sendChatMessage(
        currentChatId,
        failedMessage.content,
        currentUser._id,
        failedMessage.tempId
      );
    } catch (error) {
      console.error('Error retrying message:', error);

      setMessages(prevMessages =>
        prevMessages.map(msg =>
          msg._id === failedMessage._id
            ? { ...msg, status: 'failed' }
            : msg
        )
      );
    }
  };

  const handleDeleteMessage = async (messageId) => {
    try {
      await apiService.deleteMessage(messageId);

      setMessages(prevMessages =>
        prevMessages.map(msg =>
          msg._id === messageId
            ? { ...msg, deleted: true, content: "This message was deleted" }
            : msg
        )
      );

      socketService.getSocket().emit('messageDeleted', { messageId, chatId: currentChatId });
    } catch (error) {
      console.error('Error deleting message:', error);
    }
  };

  const handleCreateNewChat = async (userId) => {
    try {
      setIsLoading(true);
      const response = await apiService.createNewChat(currentUser._id, userId);
      const newChat = response.data;

      setActiveChats(prevChats => [newChat, ...prevChats]);
      setCurrentChatId(newChat._id);
      setIsLoading(false);
    } catch (error) {
      console.error('Error creating new chat:', error);
      setError('Failed to create new chat');
      setIsLoading(false);
    }
  };

  const currentChat = activeChats.find(chat => chat._id === currentChatId) || {};

  const chatPartner = currentChat.participants?.find(
    participant => participant._id !== currentUser._id
  ) || { name: 'Select a chat', rank: '' };

  return (
    <ErrorBoundary>
      <div className="chat-app">
        <header className="app-header">
          <div className="logo">
            <span className="logo-text">
              <span className="logo-room">ROOM</span>
              <span className="logo-mate">MATE</span>
              <br />
              <span className="logo-dhoodhoo">DHOONDHOO</span>
            </span>
          </div>
          <div className="header-right">
            <div className="user-profile">
              <span>{currentUser.name}</span>
              <button className="logout-btn" onClick={logout}>Logout</button>
            </div>
            <div className="language-selector">
              <select defaultValue="en-US">
                <option value="en-US">English (United States)</option>
              </select>
            </div>
          </div>
        </header>

        <main className="chat-container">
          <aside className="sidebar">
            <div className="chat-search">
              <input
                type="text"
                placeholder="Search chats..."
                className="search-input"
              />
            </div>

            <ChatList
              chats={activeChats}
              currentChatId={currentChatId}
              currentUserId={currentUser._id}
              onChatSelect={setCurrentChatId}
              onNewChat={handleCreateNewChat}
            />
          </aside>

          <section className="chat-main">
            <ChatHeader
              chatPartner={chatPartner}
              isOnline={socketService.isUserOnline(chatPartner._id)}
            />

            <div className="messages-container">
              {isLoading ? (
                <LoadingSpinner message="Loading messages..." />
              ) : error ? (
                <div className="error-message">
                  <p>{error}</p>
                  <button onClick={() => loadChatMessages(currentChatId)}>Try Again</button>
                </div>
              ) : messages.length === 0 ? (
                <div className="no-messages">No messages yet. Start the conversation!</div>
              ) : (
                <MessageList
                  messages={messages}
                  currentUserId={currentUser._id}
                  onRetry={handleRetry}
                  onDelete={handleDeleteMessage}
                  typingUsers={Object.keys(typingUsers)}
                  participants={currentChat.participants || []}
                />
              )}
              <div ref={messagesEndRef} />
            </div>

            <MessageInput
              value={messageInput}
              onChange={handleInputChange}
              onSubmit={handleSendMessage}
              disabled={!currentChatId || isLoading}
              placeholder="Say Something..."
            />
          </section>
        </main>
      </div>
    </ErrorBoundary>
  );
};

export default ChatApp;