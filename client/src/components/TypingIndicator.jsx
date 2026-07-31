import React from 'react';

export default function TypingIndicator({ userName }) {
    return (
        <div className="typing-bubble">
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginRight: '6px' }}>
                {userName ? `${userName} is typing` : 'Typing'}
            </span>
            <div className="typing-dot"></div>
            <div className="typing-dot"></div>
            <div className="typing-dot"></div>
        </div>
    );
}
