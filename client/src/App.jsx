import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Chat from './pages/Chat';

export default function App() {
    const { user, loading } = useAuth();
    const [authPage, setAuthPage] = useState('login'); // 'login' or 'register'

    if (loading) {
        return (
            <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
                <div style={{ textAlign: 'center' }}>
                    <div className="brand-icon" style={{ margin: '0 auto 16px auto', animation: 'spin 2s linear infinite' }}>💬</div>
                    <h3>Loading ChatSphere...</h3>
                </div>
            </div>
        );
    }

    if (!user) {
        return authPage === 'login' ? (
            <Login onSwitchToRegister={() => setAuthPage('register')} />
        ) : (
            <Register onSwitchToLogin={() => setAuthPage('login')} />
        );
    }

    return <Chat />;
}
