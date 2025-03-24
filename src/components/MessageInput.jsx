import React, { useState, useRef } from 'react';
import PropTypes from 'prop-types';
// import './MessageInput.css';

const MessageInput = ({ value, onChange, onSubmit, placeholder }) => {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const fileInputRef = useRef(null);
  
  const toggleEmojiPicker = () => {
    setShowEmojiPicker(prev => !prev);
  };
  
  const handleEmojiSelect = (emoji) => {
    onChange({ 
      target: { 
        value: value + emoji 
      } 
    });
    setShowEmojiPicker(false);
  };
  
  const handleAttachmentClick = () => {
    fileInputRef.current.click();
  };
  
  const handleFileChange = (e) => {
    console.log('File selected:', e.target.files);
    e.target.value = null;
  };

  return (
    <form className="message-input-container" onSubmit={onSubmit}>
      <button 
        type="button" 
        className="attachment-button"
        onClick={handleAttachmentClick}
        
        aria-label="Attach file"
      >
        <i className="attachment-icon">📎</i>
      </button>
      
      <input 
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        style={{ display: 'none' }}
        multiple
      />
      
      <input
        type="text"
        placeholder={placeholder || "Type a message..."}
        value={value}
        onChange={onChange}
        className="message-input"
        
      />
      
      <button 
        type="button" 
        className="emoji-button"
        onClick={toggleEmojiPicker}
        
        aria-label="Add emoji"
      >
        <i className="emoji-icon">😊</i>
      </button>
      
      {showEmojiPicker && (
        <div className="emoji-picker">
          <div className="emoji-list">
            {['😊', '😂', '❤️', '👍', '🔥', '🎉', '🙏', '😍', '🤔', '😢'].map(emoji => (
              <button 
                key={emoji}
                type="button"
                className="emoji-item"
                onClick={() => handleEmojiSelect(emoji)}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}
      
      <button 
        type="submit" 
        className="send-button"
        
        aria-label="Send message"
      >
        <i className="send-icon">➤</i>
      </button>
    </form>
  );
};

MessageInput.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  placeholder: PropTypes.string
};

export default MessageInput;