import { io } from 'socket.io-client';

let socket = null;

export function connectSocket(token) {
    if (!socket) {
        socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
            auth: { token },
            autoConnect: true,
            reconnection: true
        });

        socket.on('connect', () => {
            console.log('⚡ Socket connected successfully:', socket.id);
        });

        socket.on('connect_error', (err) => {
            console.error('Socket connection error:', err.message);
        });
    }
    return socket;
}

export function disconnectSocket() {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
}

export function getSocket() {
    return socket;
}
