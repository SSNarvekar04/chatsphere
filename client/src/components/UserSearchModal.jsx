import React, { useState } from 'react';
import { X, Search, MessageSquare } from 'lucide-react';
import { userAPI, chatAPI } from '../services/api';
import StatusBadge from './StatusBadge';
import { useSocket } from '../context/SocketContext';

export default function UserSearchModal({ isOpen, onClose, onSelectConversation }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const { onlineUsers } = useSocket();

    React.useEffect(() => {
        if (isOpen) {
            setLoading(true);
            userAPI.searchUsers('')
                .then(res => setResults(res.users))
                .catch(err => console.error('Initial user load error:', err))
                .finally(() => setLoading(false));
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSearch = async (e) => {
        const value = e.target.value;
        setQuery(value);

        try {
            setLoading(true);
            const res = await userAPI.searchUsers(value);
            setResults(res.users);
        } catch (err) {
            console.error('Search error:', err);
        } finally {
            setLoading(false);
        }
    };

    const startChat = async (targetUser) => {
        try {
            const res = await chatAPI.createConversation({ recipientId: targetUser.id, isGroup: false });
            await onSelectConversation(res.conversationId);
            onClose();
        } catch (err) {
            alert('Failed to start conversation: ' + err.message);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Find & Chat with Users</h3>
                    <button className="btn-icon" onClick={onClose}>
                        <X size={18} />
                    </button>
                </div>

                <div className="search-box">
                    <Search size={18} className="search-icon" />
                    <input 
                        type="text" 
                        className="search-input" 
                        placeholder="Search by name or email..." 
                        value={query}
                        onChange={handleSearch}
                        autoFocus
                    />
                </div>

                <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                    {loading && <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center' }}>Searching...</p>}
                    
                    {!loading && results.length === 0 && query.trim() !== '' && (
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center' }}>No users found matching "{query}"</p>
                    )}

                    {results.map((u) => {
                        const isOnline = onlineUsers.has(u.id) || Boolean(u.is_online);
                        return (
                            <div 
                                key={u.id} 
                                className="conv-item" 
                                style={{ borderRadius: '12px', border: '1px solid var(--border-color)' }}
                                onClick={() => startChat(u)}
                            >
                                <div className="avatar-wrapper">
                                    {u.profile_photo ? (
                                        <img src={u.profile_photo} alt={u.name} className="avatar" />
                                    ) : (
                                        <div className="avatar">{u.name.charAt(0).toUpperCase()}</div>
                                    )}
                                    <StatusBadge isOnline={isOnline} />
                                </div>
                                <div className="conv-info">
                                    <div className="conv-name">{u.name}</div>
                                    <div className="conv-last-msg">{u.bio || u.email}</div>
                                </div>
                                <button className="btn-icon" style={{ background: 'var(--accent-light)', color: 'var(--accent-color)', border: 'none' }}>
                                    <MessageSquare size={16} />
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
