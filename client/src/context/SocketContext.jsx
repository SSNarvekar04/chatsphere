import React, { createContext, useContext, useEffect, useState } from 'react';
import { connectSocket, disconnectSocket, getSocket } from '../services/socket';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export function SocketProvider({ children }) {
    const { token, user } = useAuth();
    const [socket, setSocket] = useState(null);
    const [onlineUsers, setOnlineUsers] = useState(new Set());

    useEffect(() => {
        if (token && user) {
            const s = connectSocket(token);
            setSocket(s);

            s.on('user_online', ({ userId }) => {
                setOnlineUsers(prev => new Set(prev).add(userId));
            });

            s.on('user_offline', ({ userId }) => {
                setOnlineUsers(prev => {
                    const next = new Set(prev);
                    next.delete(userId);
                    return next;
                });
            });

            return () => {
                disconnectSocket();
                setSocket(null);
            };
        } else {
            disconnectSocket();
            setSocket(null);
        }
    }, [token, user]);

    return (
        <SocketContext.Provider value={{ socket, onlineUsers }}>
            {children}
        </SocketContext.Provider>
    );
}

export function useSocket() {
    return useContext(SocketContext);
}
