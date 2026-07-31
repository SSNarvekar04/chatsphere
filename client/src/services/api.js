const API_BASE = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api';

export async function request(endpoint, options = {}) {
    const token = localStorage.getItem('chatsphere_token');
    
    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {})
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || 'An error occurred with the request.');
    }

    return data;
}

export const authAPI = {
    register: (name, email, password) => request('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
    login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    getMe: () => request('/auth/me')
};

export const userAPI = {
    searchUsers: (query) => request(`/users?search=${encodeURIComponent(query)}`),
    getProfile: (id) => request(`/users/${id}`),
    updateProfile: (data) => request('/users/profile', { method: 'PUT', body: JSON.stringify(data) })
};

export const chatAPI = {
    getConversations: () => request('/conversations'),
    createConversation: (data) => request('/conversations', { method: 'POST', body: JSON.stringify(data) }),
    getMessages: (conversationId) => request(`/messages/${conversationId}`),
    sendMessage: (data) => request('/messages', { method: 'POST', body: JSON.stringify(data) }),
    deleteMessage: (id) => request(`/messages/${id}`, { method: 'DELETE' })
};

export const blockAPI = {
    getBlockedUsers: () => request('/blocks'),
    toggleBlockUser: (userId) => request(`/blocks/${userId}`, { method: 'POST' })
};

export async function uploadFile(file) {
    const token = localStorage.getItem('chatsphere_token');
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`
        },
        body: formData
    });

    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.error || 'File upload failed');
    }
    return data;
}
