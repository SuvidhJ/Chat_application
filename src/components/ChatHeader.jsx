import React, { useState } from 'react';
import PropTypes from 'prop-types';
// import './ChatHeader.css';

const ChatHeader = ({ chatPartner, isOnline }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  
  const toggleMenu = () => {
    setMenuOpen(prev => !prev);
  };

  return (
    <div className="chat-header">
      <div className="user-info">
        <div className="avatar-circle">
          {chatPartner.avatar ? (
            <img src={chatPartner.avatar} alt={chatPartner.name} className="user-avatar" />
          ) : (
            <div className="avatar-placeholder">
              {chatPartner.name ? chatPartner.name.charAt(0).toUpperCase() : '?'}
            </div>
          )}
          {isOnline && <span className="online-indicator"></span>}
        </div>
        <div className="user-details">
          <h3>{chatPartner.name || 'Select a chat'}</h3>
          <span className="user-status">
            {isOnline ? 'Online' : 'Offline'} 
            {chatPartner.rank && ` • Rank: ${chatPartner.rank}`}
          </span>
        </div>
      </div>
      
      <div className="chat-actions">
        <button 
          className="more-options-btn"
          onClick={toggleMenu}
          aria-label="More options"
        >
          <i className="dots-icon">⋮</i>
        </button>
        
        {menuOpen && (
          <div className="dropdown-menu">
            <ul>
              <li><button>View Profile</button></li>
              <li><button>Search in Conversation</button></li>
              <li><button>Clear Chat</button></li>
              <li><button className="danger">Block User</button></li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

ChatHeader.propTypes = {
  chatPartner: PropTypes.shape({
    _id: PropTypes.string,
    name: PropTypes.string,
    rank: PropTypes.string,
    avatar: PropTypes.string
  }).isRequired,
  isOnline: PropTypes.bool
};

ChatHeader.defaultProps = {
  isOnline: false
};

export default ChatHeader;