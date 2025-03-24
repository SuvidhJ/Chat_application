import React from 'react';
import PropTypes from 'prop-types';
import { format } from 'date-fns';
// import './MessageList.css';

const MessageList = ({ messages, currentUserId, onRetry, onDelete, typingUsers, participants }) => {
  const getMessageTime = (timestamp) => {
    try {
      return format(new Date(timestamp), 'h:mm a');
    } catch (error) {
      return '';
    }
  };

  const getUserName = (userId) => {
    const participant = participants.find(p => p._id === userId);
    return participant ? participant.name : 'Unknown User';
  };

  return (
    <div className="message-list">
      {messages.map((message, index) => {
        const isSentByCurrentUser = message.sender === currentUserId;
        const showAvatar = index === 0 || 
                           messages[index - 1].sender !== message.sender;
        const messageTime = getMessageTime(message.createdAt);
        
        return (
          <div 
            key={message._id} 
            className={`message-wrapper ${isSentByCurrentUser ? 'sent' : 'received'}`}
          >
            {!isSentByCurrentUser && showAvatar && (
              <div className="message-avatar">
                {participants.find(p => p._id === message.sender)?.avatar ? (
                  <img 
                    src={participants.find(p => p._id === message.sender).avatar} 
                    alt={getUserName(message.sender)} 
                  />
                ) : (
                  <div className="avatar-placeholder">
                    {getUserName(message.sender).charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
            )}
            
            <div className={`message ${isSentByCurrentUser ? 'message-sent' : 'message-received'} ${message.status === 'failed' ? 'message-failed' : ''}`}>
              <div className="message-bubble">
                {message.deleted ? (
                  <p className="deleted-message">{message.content}</p>
                ) : (
                  <p>{message.content}</p>
                )}
                
                <div className="message-meta">
                  <span className="message-time">{messageTime}</span>
                  {isSentByCurrentUser && (
                    <span className="message-status">
                      {message.status === 'sending' ? (
                        <i className="status-icon sending">⌛</i>
                      ) : message.status === 'sent' || !message.status ? (
                        <i className="status-icon sent">✓</i>
                      ) : message.status === 'delivered' ? (
                        <i className="status-icon delivered">✓✓</i>
                      ) : message.status === 'read' ? (
                        <i className="status-icon read">✓✓</i>
                      ) : null}
                    </span>
                  )}
                </div>
              </div>
              
              {message.status === 'failed' && (
                <div className="message-failed-indicator">
                  <span>Failed to send</span>
                  <button onClick={() => onRetry(message)}>Retry</button>
                </div>
              )}
              
              {isSentByCurrentUser && !message.deleted && (
                <div className="message-actions">
                  <button 
                    className="delete-btn" 
                    onClick={() => onDelete(message._id)}
                    aria-label="Delete message"
                  >
                    <i className="delete-icon">🗑️</i>
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })}
      
      {typingUsers.length > 0 && (
        <div className="typing-indicator">
          <div className="typing-avatar">
            <div className="avatar-placeholder">
              {getUserName(typingUsers[0]).charAt(0).toUpperCase()}
            </div>
          </div>
          <div className="typing-bubble">
            <span className="typing-dots">
              <span className="dot"></span>
              <span className="dot"></span>
              <span className="dot"></span>
            </span>
            <span className="typing-text">
              {typingUsers.length === 1 
                ? `${getUserName(typingUsers[0])} is typing...` 
                : `${typingUsers.length} people are typing...`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

MessageList.propTypes = {
  messages: PropTypes.array.isRequired,
  currentUserId: PropTypes.string.isRequired,
  onRetry: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  typingUsers: PropTypes.array.isRequired,
  participants: PropTypes.array.isRequired
};

export default MessageList;