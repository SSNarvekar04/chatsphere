import React, { useState } from 'react';
import { MessageSquare, User, Mail, Lock, ArrowRight } from 'lucide-react';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Register({ onSwitchToLogin }) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            setLoading(true);
            const res = await authAPI.register(name, email, password);
            login(res.token, res.user);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)', padding: '20px' }}>
            <div className="modal-card" style={{ maxWidth: '400px', width: '100%' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', textAlign: 'center', marginBottom: '8px' }}>
                    <div className="brand-icon" style={{ width: '48px', height: '48px', borderRadius: '14px' }}>
                        <MessageSquare size={26} />
                    </div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: '700' }}>Create Account</h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Join ChatSphere and connect instantly</p>
                </div>

                {error && (
                    <div style={{ background: 'rgba(239, 68, 68, 0.15)', color: 'var(--danger-color)', padding: '10px 14px', borderRadius: '10px', fontSize: '0.85rem', textAlign: 'center' }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div className="form-group">
                        <label>Full Name</label>
                        <div className="search-box">
                            <User size={18} className="search-icon" />
                            <input 
                                type="text" 
                                className="search-input" 
                                placeholder="John Doe" 
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Email Address</label>
                        <div className="search-box">
                            <Mail size={18} className="search-icon" />
                            <input 
                                type="email" 
                                className="search-input" 
                                placeholder="name@example.com" 
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Password</label>
                        <div className="search-box">
                            <Lock size={18} className="search-icon" />
                            <input 
                                type="password" 
                                className="search-input" 
                                placeholder="At least 6 characters" 
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                minLength={6}
                            />
                        </div>
                    </div>

                    <button type="submit" className="btn-primary" disabled={loading} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                        <span>{loading ? 'Creating account...' : 'Create Account'}</span>
                        {!loading && <ArrowRight size={18} />}
                    </button>
                </form>

                <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
                    Already have an account?{' '}
                    <button 
                        onClick={onSwitchToLogin}
                        style={{ background: 'none', border: 'none', color: 'var(--accent-color)', fontWeight: '600', cursor: 'pointer', padding: 0 }}
                    >
                        Sign in
                    </button>
                </div>
            </div>
        </div>
    );
}
