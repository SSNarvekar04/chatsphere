import React from 'react';

export default function StatusBadge({ isOnline }) {
    return (
        <span 
            className={`status-dot ${isOnline ? 'status-online' : 'status-offline'}`}
            title={isOnline ? 'Online' : 'Offline'}
        />
    );
}
