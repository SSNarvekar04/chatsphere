import React, { useState } from 'react';
import { X, Camera } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { userAPI, uploadFile } from '../services/api';

export default function ProfileModal({ isOpen, onClose }) {
    const { user, updateUser } = useAuth();
    const [name, setName] = useState(user?.name || '');
    const [bio, setBio] = useState(user?.bio || '');
    const [photo, setPhoto] = useState(user?.profile_photo || '');
    const [loading, setLoading] = useState(false);

    if (!isOpen || !user) return null;

    const handlePhotoUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            setLoading(true);
            const res = await uploadFile(file);
            setPhoto(res.url);
        } catch (err) {
            alert('Avatar upload failed: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);
            const res = await userAPI.updateProfile({ name, bio, profile_photo: photo });
            updateUser(res.user);
            onClose();
        } catch (err) {
            alert('Failed to update profile: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Profile Settings</h3>
                    <button className="btn-icon" onClick={onClose}>
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                        <div style={{ position: 'relative' }}>
                            {photo ? (
                                <img src={photo} alt="Avatar" className="avatar" style={{ width: '80px', height: '80px' }} />
                            ) : (
                                <div className="avatar" style={{ width: '80px', height: '80px', fontSize: '2rem' }}>
                                    {name.charAt(0).toUpperCase()}
                                </div>
                            )}
                            <label 
                                htmlFor="avatar-upload"
                                style={{ position: 'absolute', bottom: '0', right: '0', background: 'var(--accent-color)', color: 'white', padding: '6px', borderRadius: '50%', cursor: 'pointer' }}
                            >
                                <Camera size={14} />
                            </label>
                            <input id="avatar-upload" type="file" onChange={handlePhotoUpload} style={{ display: 'none' }} />
                        </div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{user.email}</span>
                    </div>

                    <div className="form-group">
                        <label>Display Name</label>
                        <input 
                            type="text" 
                            className="form-input"
                            value={name} 
                            onChange={(e) => setName(e.target.value)} 
                            required 
                        />
                    </div>

                    <div className="form-group">
                        <label>About / Bio</label>
                        <input 
                            type="text" 
                            className="form-input"
                            value={bio} 
                            onChange={(e) => setBio(e.target.value)} 
                        />
                    </div>

                    <button type="submit" className="btn-primary" disabled={loading}>
                        {loading ? 'Saving...' : 'Save Profile'}
                    </button>
                </form>
            </div>
        </div>
    );
}
