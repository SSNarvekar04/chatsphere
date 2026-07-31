# ChatSphere – Real-Time Chatting Website

**Implementation & Documentation | MCA Portfolio Project**

ChatSphere is a modern, real-time web chatting application built with React.js, Express.js, Socket.IO, and PostgreSQL / Supabase. Users can register, manage profiles, search for other users, engage in 1-on-1 and group chats, receive real-time presence (online/offline) & typing status updates, track read receipts (sent/delivered/seen), toggle dark/light themes, and block unwanted users.

---

## 🚀 Recommended Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React.js + Vite + CSS3 | Dynamic UI, responsive design, glassmorphism & themes |
| **Backend** | Node.js + Express.js | REST APIs & business logic |
| **Real-time** | Socket.IO | Instant messaging, typing indicators, presence & status |
| **Database** | PostgreSQL / Supabase | Persistent application data (`schema.sql` included) |
| **Auth** | JWT + bcryptjs | Secure authentication & password hashing |
| **File Storage** | Multer / Supabase Storage | Avatar & media attachment handling |

---

## 📁 Folder Structure

```text
chatsphere/
├── client/
│   ├── src/
│   │   ├── components/       # Navbar, Sidebar, ChatWindow, Modals, StatusBadge
│   │   ├── context/          # AuthContext, SocketContext, ThemeContext
│   │   ├── pages/            # Login, Register, Chat
│   │   ├── services/         # API & Socket helpers
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css         # Glassmorphic themes & design system
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── server/
│   ├── config/               # db.js (PostgreSQL pool + SQLite fallback)
│   ├── controllers/          # authController, userController, chatController, blockController
│   ├── middleware/           # auth.js (JWT Verification)
│   ├── routes/               # auth, users, conversations, messages, blocks
│   ├── socket/               # socketHandler.js (WebSocket logic)
│   ├── uploads/              # Media upload directory
│   ├── server.js             # Express + Socket.IO Entry point
│   ├── .env
│   └── package.json
├── schema.sql                # PostgreSQL / Supabase DDL Schema
└── README.md
```

---

## 🛢️ Database Schema (`schema.sql`)

- **`users`**: `id`, `name`, `email`, `password_hash`, `profile_photo`, `bio`, `is_online`, `last_seen`, `created_at`
- **`conversations`**: `id`, `type` (`direct`/`group`), `name`, `avatar`, `created_by`, `created_at`
- **`conversation_members`**: `id`, `conversation_id`, `user_id`, `joined_at`
- **`messages`**: `id`, `conversation_id`, `sender_id`, `message_text`, `media_url`, `message_type`, `created_at`
- **`message_status`**: `id`, `message_id`, `user_id`, `status` (`sent`/`delivered`/`seen`), `updated_at`
- **`blocked_users`**: `id`, `blocker_id`, `blocked_id`, `created_at`

---

## 🔌 API & Socket.IO Specification

### Key REST Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register new account |
| `POST` | `/api/auth/login` | Authenticate & receive JWT token |
| `GET` | `/api/auth/me` | Fetch authenticated profile |
| `GET` | `/api/users?search=...` | Search users by name/email |
| `PUT` | `/api/users/profile` | Update profile details / avatar |
| `GET` | `/api/conversations` | Fetch user conversation list |
| `POST` | `/api/conversations` | Create 1-on-1 or group chat |
| `GET` | `/api/messages/:conversationId` | Fetch chat history |
| `POST` | `/api/messages` | Send message / media |
| `DELETE` | `/api/messages/:id` | Delete own message |
| `POST` | `/api/blocks/:userId` | Block or unblock user |

### Socket.IO Events

- `user_online` / `user_offline`: Real-time user presence updates.
- `join_conversation`: Join conversation room for real-time streaming.
- `send_message` / `receive_message`: Send and broadcast real-time messages.
- `typing_start` / `typing_stop`: Broadcast typing indicator to recipients.
- `message_delivered` / `message_seen`: Sync message delivery and read status.

---

## 🛠️ Local Development Setup

### 1. Backend Setup
```bash
cd server
npm install
npm run dev
```
*The server will start on `http://localhost:5000`.*

### 2. Frontend Setup
```bash
cd client
npm install
npm run dev
```
*The frontend will start on `http://localhost:5173`.*

---

## 🌐 Deployment Guidelines

- **Frontend Hosting**: Vercel or Netlify (`cd client && npm run build`).
- **Backend Hosting**: Render or Railway (`cd server && npm start`).
- **Database**: Supabase PostgreSQL (execute `schema.sql` in Supabase SQL Editor and set `DATABASE_URL` in backend `.env`).
