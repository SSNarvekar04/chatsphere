import React from 'react';
import { Search, UserPlus, Users, MessageSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import StatusBadge from './StatusBadge';

export default function Sidebar({
    conversations,
    activeConvId,
    onSelectConversation,
    onOpenSearch,
    onOpenCreateGroup,
    onOpenProfile,
    mobileHidden
}) {
    const { user } = useAuth();
    const { onlineUsers } = useSocket();

    return (
        <aside className={`sidebar${mobileHidden ? ' hidden' : ''}`}>
            <div className="sidebar-header">
                <div className="user-profile-bar">
                    <div 
                        style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}
                        onClick={onOpenProfile}
                    >
                        <div className="avatar-wrapper">
                            {user?.profile_photo ? (
                                <img src={user.profile_photo} alt={user.name} className="avatar" />
                            ) : (
                                <div className="avatar">{user?.name?.charAt(0).toUpperCase()}</div>
                            )}
                            <StatusBadge isOnline={true} />
                        </div>
                        <div>
                            <div style={{ fontWeight: '600', fontSize: '0.95rem' }}>{user?.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Online</div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '6px' }}>
                        <button className="btn-icon" onClick={onOpenSearch} title="New Direct Message">
                            <UserPlus size={18} />
                        </button>
                        <button className="btn-icon" onClick={onOpenCreateGroup} title="Create Group Chat">
                            <Users size={18} />
                        </button>
                    </div>
                </div>
            </div>

            <div className="conversations-list">
                {conversations.length === 0 ? (
                    <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        No conversations yet.<br />Click <UserPlus size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> to search & start chatting!
                    </div>
                ) : (
                    conversations.map(conv => {
                        const isActive = conv.id === activeConvId;
                        const isDirect = conv.type === 'direct';
                        const isOnline = isDirect && conv.partner ? (onlineUsers.has(conv.partner.id) || Boolean(conv.partner.is_online)) : false;

                        return (
                            <div 
                                key={conv.id} 
                                className={`conv-item ${isActive ? 'active' : ''}`}
                                onClick={() => onSelectConversation(conv.id)}
                            >
                                <div className="avatar-wrapper">
                                    {conv.displayAvatar ? (
                                        <img src={conv.displayAvatar} alt={conv.displayName} className="avatar" />
                                    ) : (
                                        <div className="avatar" style={{ background: isDirect ? 'var(--accent-light)' : '#a855f720', color: isDirect ? 'var(--accent-color)' : '#a855f7' }}>
                                            {isDirect ? conv.displayName.charAt(0).toUpperCase() : <Users size={18} />}
                                        </div>
                                    )}
                                    {isDirect && <StatusBadge isOnline={isOnline} />}
                                </div>

                                <div className="conv-info">
                                    <div className="conv-top">
                                        <span className="conv-name">{conv.displayName}</span>
                                        {conv.lastMessage && (
                                            <span className="conv-time">
                                                {new Date(conv.lastMessage.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        )}
                                    </div>
                                    <div className="conv-bottom">
                                        <span className="conv-last-msg">
                                            {conv.lastMessage ? conv.lastMessage.message_text || '[Media]' : 'Started conversation'}
                                        </span>
                                        {conv.unreadCount > 0 && (
                                            <span className="unread-badge">{conv.unreadCount}</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </aside>
    );
}
