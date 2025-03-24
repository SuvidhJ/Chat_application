import React from 'react';
import PropTypes from 'prop-types';
import { formatDistanceToNow } from 'date-fns';
// import './ChatList.css';

const ChatList = ({ chats, currentChatId, currentUserId, onChatSelect, onNewChat }) => {
  const truncateMessage = (message, maxLength = 30) => {
    if (!message) return '';
    return message.length > maxLength 
      ? `${message.substring(0, maxLength)}...` 
      : message;
  };

  const formatLastMessageTime = (timestamp) => {
    if (!timestamp) return '';
    try {
      return formatDistanceToNow(new Date(timestamp), { addSuffix: true });
    } catch (error) {
      return '';
    }
  };

  return (
    <div className="chat-list">
      <div className="chat-list-header">
        <h2>Conversations</h2>
        <button 
          className="new-chat-button"
          onClick={() => onNewChat()}
        >
          <i className="plus-icon">+</i> New Chat
        </button>
      </div>

      {chats.length === 0 ? (
        <div className="no-chats">
          <p>No conversations yet.</p>
          <p>Start a new chat to connect with roommates!</p>
        </div>
      ) : (
        <ul className="chats">
          {chats.map((chat) => {
            const partner = chat.participants.find(p => p._id !== currentUserId) || {};
            const isActive = chat._id === currentChatId;
            const lastMessageSender = chat.lastMessage?.sender === currentUserId ? 'You: ' : '';
            
            return (
              <li 
                key={chat._id} 
                className={`chat-item ${isActive ? 'active' : ''}`}
                onClick={() => onChatSelect(chat._id)}
              >
                <div className="chat-avatar">
                  {partner.avatar ? (
                    <img src={partner.avatar} alt={partner.name} />
                  ) : (
                    <div className="avatar-placeholder">
                      {partner.name ? partner.name.charAt(0).toUpperCase() : '?'}
                    </div>
                  )}
                  {partner.isOnline && <span className="online-indicator"></span>}
                </div>
                <div className="chat-info">
                  <div className="chat-top-row">
                    <h3 className="chat-name">{partner.name || 'Unknown User'}</h3>
                    <span className="chat-time">
                      {formatLastMessageTime(chat.lastMessage?.createdAt)}
                    </span>
                  </div>
                  <div className="chat-bottom-row">
                    <p className="chat-last-message">
                      {lastMessageSender}
                      {truncateMessage(chat.lastMessage?.content || 'Start chatting')}
                    </p>
                    {chat.unreadCount > 0 && (
                      <span className="unread-badge">{chat.unreadCount}</span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

ChatList.propTypes = {
  chats: PropTypes.array.isRequired,
  currentChatId: PropTypes.string,
  currentUserId: PropTypes.string.isRequired,
  onChatSelect: PropTypes.func.isRequired,
  onNewChat: PropTypes.func.isRequired
};

export default ChatList;