import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import UserSearchModal from '../components/UserSearchModal';
import CreateGroupModal from '../components/CreateGroupModal';
import ProfileModal from '../components/ProfileModal';
import { chatAPI } from '../services/api';
import { useSocket } from '../context/SocketContext';

export default function Chat() {
    const [conversations, setConversations] = useState([]);
    const [activeConvId, setActiveConvId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [typingUser, setTypingUser] = useState(null);
    const [mobileShowSidebar, setMobileShowSidebar] = useState(true); // mobile nav state

    // Modal Visibility States
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);

    const { socket } = useSocket();

    // Load initial conversation list
    const fetchConversations = async () => {
        try {
            const res = await chatAPI.getConversations();
            setConversations(res.conversations);
        } catch (err) {
            console.error('Error loading conversations:', err);
        }
    };

    useEffect(() => {
        fetchConversations();
    }, []);

    // Load messages when active conversation changes
    useEffect(() => {
        if (activeConvId) {
            chatAPI.getMessages(activeConvId)
                .then(res => {
                    setMessages(res.messages);
                })
                .catch(err => {
                    console.error('Error fetching messages:', err);
                });

            if (socket) {
                socket.emit('join_conversation', { conversationId: activeConvId });
            }
        }
    }, [activeConvId, socket]);

    // Socket Event Listeners
    useEffect(() => {
        if (!socket) return;

        const handleReceiveMessage = (newMsg) => {
            if (newMsg.conversation_id === activeConvId) {
                setMessages(prev => [...prev, newMsg]);

                // Emit delivered / seen event
                socket.emit('message_seen', {
                    messageId: newMsg.id,
                    conversationId: activeConvId
                });
            }
            fetchConversations();
        };

        const handleTypingStart = ({ conversationId, userName }) => {
            if (conversationId === activeConvId) {
                setTypingUser(userName);
            }
        };

        const handleTypingStop = ({ conversationId }) => {
            if (conversationId === activeConvId) {
                setTypingUser(null);
            }
        };

        const handleConversationUpdated = () => {
            fetchConversations();
        };

        const handleStatusUpdated = ({ messageId, status }) => {
            setMessages(prev => prev.map(m => m.id === messageId ? { ...m, status } : m));
        };

        socket.on('receive_message', handleReceiveMessage);
        socket.on('typing_start', handleTypingStart);
        socket.on('typing_stop', handleTypingStop);
        socket.on('conversation_updated', handleConversationUpdated);
        socket.on('message_status_updated', handleStatusUpdated);

        return () => {
            socket.off('receive_message', handleReceiveMessage);
            socket.off('typing_start', handleTypingStart);
            socket.off('typing_stop', handleTypingStop);
            socket.off('conversation_updated', handleConversationUpdated);
            socket.off('message_status_updated', handleStatusUpdated);
        };
    }, [socket, activeConvId]);

    const activeConversation = conversations.find(c => c.id === activeConvId);

    const handleSendMessage = async (msgData) => {
        if (!activeConvId) return;

        try {
            const payload = {
                ...msgData,
                conversation_id: activeConvId
            };

            // Send via Socket.IO if connected, or via REST API fallback
            if (socket && socket.connected) {
                socket.emit('send_message', payload);
            } else {
                const res = await chatAPI.sendMessage(payload);
                setMessages(prev => [...prev, res.message]);
                fetchConversations();
            }
        } catch (err) {
            alert('Failed to send message: ' + err.message);
        }
    };

    const handleDeleteMessage = async (messageId) => {
        try {
            await chatAPI.deleteMessage(messageId);
            setMessages(prev => prev.filter(m => m.id !== messageId));
            fetchConversations();
        } catch (err) {
            alert('Failed to delete message: ' + err.message);
        }
    };

    const handleSelectConversation = async (convId) => {
        await fetchConversations();
        setActiveConvId(convId);
        setConversations(prev => prev.map(c => c.id === convId ? { ...c, unreadCount: 0 } : c));
        setMobileShowSidebar(false); // hide sidebar on mobile when chat opens
    };

    const handleMobileBack = () => {
        setMobileShowSidebar(true); // show sidebar on back press
        setActiveConvId(null);
    };

    return (
        <div className="app-container">
            <Navbar onOpenProfile={() => setIsProfileOpen(true)} />

            <div className="chat-layout">
                <Sidebar 
                    conversations={conversations}
                    activeConvId={activeConvId}
                    onSelectConversation={handleSelectConversation}
                    onOpenSearch={() => setIsSearchOpen(true)}
                    onOpenCreateGroup={() => setIsCreateGroupOpen(true)}
                    onOpenProfile={() => setIsProfileOpen(true)}
                    mobileHidden={!mobileShowSidebar}
                />

                <ChatWindow 
                    conversation={activeConversation}
                    messages={messages}
                    typingUser={typingUser}
                    onSendMessage={handleSendMessage}
                    onDeleteMessage={handleDeleteMessage}
                    onMobileBack={handleMobileBack}
                    mobileShowSidebar={mobileShowSidebar}
                />
            </div>

            <UserSearchModal 
                isOpen={isSearchOpen}
                onClose={() => setIsSearchOpen(false)}
                onSelectConversation={handleSelectConversation}
            />

            <CreateGroupModal 
                isOpen={isCreateGroupOpen}
                onClose={() => setIsCreateGroupOpen(false)}
                onGroupCreated={async (convId) => {
                    await fetchConversations();
                    setActiveConvId(convId);
                }}
            />

            <ProfileModal 
                isOpen={isProfileOpen}
                onClose={() => setIsProfileOpen(false)}
            />
        </div>
    );
}
