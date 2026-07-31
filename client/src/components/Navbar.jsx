import React from 'react';
import { MessageSquare, Sun, Moon, LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function Navbar({ onOpenProfile }) {
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();

    return (
        <nav className="navbar">
            <div className="navbar-brand">
                <div className="brand-icon">
                    <MessageSquare size={20} />
                </div>
                <span>ChatSphere</span>
            </div>

            <div className="nav-actions">
                <button className="btn-icon" onClick={toggleTheme} title="Toggle Theme">
                    {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                </button>

                {user && (
                    <>
                        <button className="btn-icon" onClick={onOpenProfile} title="Profile Settings">
                            <User size={20} />
                        </button>
                        <button className="btn-icon" onClick={logout} title="Logout">
                            <LogOut size={20} />
                        </button>
                    </>
                )}
            </div>
        </nav>
    );
}
