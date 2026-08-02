import React, { useEffect, useRef, useState } from 'react';
import { ShieldAlert, Trash2, Check, CheckCheck, FileText, Image as ImageIcon, Users, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import StatusBadge from './StatusBadge';
import TypingIndicator from './TypingIndicator';
import MessageInput from './MessageInput';
import { blockAPI, chatAPI } from '../services/api';

export default function ChatWindow({ conversation, messages, typingUser, onSendMessage, onDeleteMessage, onMobileBack, mobileShowSidebar }) {
    const { user } = useAuth();
    const { onlineUsers, socket } = useSocket();
    const messagesEndRef = useRef(null);
    const [isBlocked, setIsBlocked] = useState(false);

    const isDirect = conversation?.type === 'direct';
    const partner = isDirect ? conversation?.partner : null;
    const isPartnerOnline = partner ? (onlineUsers.has(partner.id) || Boolean(partner.is_online)) : false;

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, typingUser]);

    useEffect(() => {
        if (partner) {
            blockAPI.getBlockedUsers()
                .then(res => {
                    const blocked = res.blockedUsers.some(u => u.id === partner.id);
                    setIsBlocked(blocked);
                })
                .catch(err => console.error(err));
        }
    }, [partner]);

    const handleToggleBlock = async () => {
        if (!partner) return;
        try {
            const res = await blockAPI.toggleBlockUser(partner.id);
            setIsBlocked(res.isBlocked);
            alert(res.message);
        } catch (err) {
            alert('Failed to block/unblock user: ' + err.message);
        }
    };

    const handleTypingStart = () => {
        if (socket && conversation) {
            socket.emit('typing_start', { conversationId: conversation.id });
        }
    };

    const handleTypingStop = () => {
        if (socket && conversation) {
            socket.emit('typing_stop', { conversationId: conversation.id });
        }
    };

    if (!conversation) {
        return (
            <div className="empty-chat">
                <div className="empty-chat-icon">
                    <Users size={36} />
                </div>
                <h3>Welcome to ChatSphere!</h3>
                <p>Select an existing conversation or search for users to start chatting.</p>
            </div>
        );
    }

    return (
        <main className="chat-window">
            <div className="chat-header">
                <div className="header-user">
                    <button
                        className="btn-back-mobile"
                        onClick={onMobileBack}
                        title="Back to conversations"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div className="avatar-wrapper">
                        {conversation.displayAvatar ? (
                            <img src={conversation.displayAvatar} alt={conversation.displayName} className="avatar" />
                        ) : (
                            <div className="avatar" style={{ background: isDirect ? 'var(--accent-light)' : '#a855f720', color: isDirect ? 'var(--accent-color)' : '#a855f7' }}>
                                {isDirect ? conversation.displayName.charAt(0).toUpperCase() : <Users size={18} />}
                            </div>
                        )}
                        {isDirect && <StatusBadge isOnline={isPartnerOnline} />}
                    </div>

                    <div className="header-user-info">
                        <h3>{conversation.displayName}</h3>
                        <span>
                            {isDirect ? (
                                isPartnerOnline ? 'Online' : partner?.last_seen ? `Last seen ${new Date(partner.last_seen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Offline'
                            ) : (
                                `${conversation.members?.length || 0} Members`
                            )}
                        </span>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                    {isDirect && (
                        <button 
                            className="btn-icon" 
                            onClick={handleToggleBlock} 
                            title={isBlocked ? 'Unblock User' : 'Block User'}
                            style={{ color: isBlocked ? 'var(--danger-color)' : 'var(--text-secondary)' }}
                        >
                            <ShieldAlert size={18} />
                        </button>
                    )}
                </div>
            </div>

            <div className="messages-container">
                {messages.map(msg => {
                    const isOwn = msg.sender_id === user.id;

                    return (
                        <div key={msg.id} className={`message-row ${isOwn ? 'own' : 'other'}`}>
                            <div className="message-bubble">
                                {!isOwn && !isDirect && (
                                    <div style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--accent-color)', marginBottom: '4px' }}>
                                        {msg.sender_name}
                                    </div>
                                )}

                                {msg.message_text && <div>{msg.message_text}</div>}

                                {msg.media_url && (
                                    msg.message_type === 'image' ? (
                                        <img src={msg.media_url} alt="Attachment" className="message-media" />
                                    ) : (
                                        <a href={msg.media_url} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', color: 'inherit', textDecoration: 'underline', fontSize: '0.85rem' }}>
                                            <FileText size={16} /> Open Attachment
                                        </a>
                                    )
                                )}

                                <div className="message-meta">
                                    <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>

                                    {isOwn && (
                                        <>
                                            <span className="status-icon">
                                                {msg.status === 'seen' ? (
                                                    <CheckCheck size={14} color="#38bdf8" />
                                                ) : msg.status === 'delivered' ? (
                                                    <CheckCheck size={14} color="var(--text-muted)" />
                                                ) : (
                                                    <Check size={14} color="var(--text-muted)" />
                                                )}
                                            </span>

                                            <button 
                                                onClick={() => onDeleteMessage(msg.id)} 
                                                style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.7)', cursor: 'pointer', marginLeft: '4px' }}
                                                title="Delete Message"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}

                {typingUser && <TypingIndicator userName={typingUser} />}
                <div ref={messagesEndRef} />
            </div>

            <MessageInput 
                onSendMessage={onSendMessage} 
                onTypingStart={handleTypingStart} 
                onTypingStop={handleTypingStop} 
            />
        </main>
    );
}
