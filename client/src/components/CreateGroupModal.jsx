import React, { useState, useEffect } from 'react';
import { X, Users, Check } from 'lucide-react';
import { userAPI, chatAPI } from '../services/api';

export default function CreateGroupModal({ isOpen, onClose, onGroupCreated }) {
    const [groupName, setGroupName] = useState('');
    const [availableUsers, setAvailableUsers] = useState([]);
    const [selectedUserIds, setSelectedUserIds] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            userAPI.searchUsers('')
                .then(res => setAvailableUsers(res.users))
                .catch(err => console.error(err));
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const toggleSelectUser = (id) => {
        setSelectedUserIds(prev => 
            prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
        );
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!groupName.trim() || selectedUserIds.length === 0) return;

        try {
            setLoading(true);
            const res = await chatAPI.createConversation({
                isGroup: true,
                name: groupName.trim(),
                memberIds: selectedUserIds
            });
            onGroupCreated(res.conversationId);
            onClose();
        } catch (err) {
            alert('Group creation failed: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Create New Group</h3>
                    <button className="btn-icon" onClick={onClose}>
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div className="form-group">
                        <label>Group Name</label>
                        <input 
                            type="text" 
                            className="form-input" 
                            placeholder="e.g. Project Team" 
                            value={groupName}
                            onChange={(e) => setGroupName(e.target.value)}
                            required
                        />
                    </div>

                    <div>
                        <label className="form-group" style={{ marginBottom: '8px' }}>Select Members ({selectedUserIds.length})</label>
                        <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {availableUsers.map(u => {
                                const isSelected = selectedUserIds.includes(u.id);
                                return (
                                    <div 
                                        key={u.id}
                                        onClick={() => toggleSelectUser(u.id)}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justify: 'space-between',
                                            padding: '8px 12px',
                                            borderRadius: '8px',
                                            background: isSelected ? 'var(--accent-light)' : 'var(--bg-tertiary)',
                                            cursor: 'pointer',
                                            border: `1px solid ${isSelected ? 'var(--accent-color)' : 'transparent'}`
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <div className="avatar" style={{ width: '32px', height: '32px', fontSize: '0.85rem' }}>
                                                {u.name.charAt(0).toUpperCase()}
                                            </div>
                                            <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>{u.name}</span>
                                        </div>
                                        {isSelected && <Check size={16} color="var(--accent-color)" />}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <button type="submit" className="btn-primary" disabled={loading || !groupName.trim() || selectedUserIds.length === 0}>
                        {loading ? 'Creating Group...' : 'Create Group'}
                    </button>
                </form>
            </div>
        </div>
    );
}
