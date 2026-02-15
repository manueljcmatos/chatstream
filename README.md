```
   _____ _           _   _____ _
  / ____| |         | | / ____| |
 | |    | |__   __ _| || (___ | |_ _ __ ___  __ _ _ __ ___
 | |    | '_ \ / _` | | \___ \| __| '__/ _ \/ _` | '_ ` _ \
 | |____| | | | (_| | | ____) | |_| | |  __/ (_| | | | | | |
  \_____|_| |_|\__,_|_||_____/ \__|_|  \___|\__,_|_| |_| |_|
```

<p align="center">
  <a href="#"><img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <a href="#"><img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" /></a>
  <a href="#"><img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" /></a>
  <a href="#"><img src="https://img.shields.io/badge/Socket.io-010101?style=for-the-badge&logo=socketdotio&logoColor=white" alt="Socket.io" /></a>
  <a href="#"><img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" alt="License: MIT" /></a>
</p>

<p align="center">
  A modern real-time chat application with AI-powered assistant, rooms, file sharing, and end-to-end message history. Built with React, Node.js, Socket.io, and PostgreSQL.
</p>

---

## Features

- **Real-Time Messaging** -- Instant message delivery powered by Socket.io with WebSocket connections
- **AI Assistant** -- Mention `@ai` in any room to get intelligent responses powered by OpenAI GPT-4o-mini
- **Chat Rooms** -- Create public or private rooms, invite members, and manage access control
- **File Upload** -- Share images and files directly in chat with drag-and-drop support
- **Typing Indicators** -- See who is currently typing in real time
- **Message Reactions** -- React to messages with emojis for quick feedback
- **Dark Mode** -- Full dark/light theme support with system preference detection
- **Authentication** -- Secure JWT-based authentication with bcrypt password hashing
- **Message History** -- Persistent message storage with PostgreSQL and infinite scroll
- **Online Presence** -- Real-time user presence indicators showing who is online

## Tech Stack

| Layer        | Technology                          |
| ------------ | ----------------------------------- |
| Frontend     | React 18, TypeScript, Vite, Tailwind CSS |
| Backend      | Node.js, Express, TypeScript        |
| Real-Time    | Socket.io                           |
| Database     | PostgreSQL                          |
| AI           | OpenAI GPT-4o-mini                  |
| Auth         | JWT, bcryptjs                       |
| Validation   | Zod                                 |
| Containers   | Docker, Docker Compose              |

## Architecture

```
                    +-------------------+
                    |   React Client    |
                    |  (Vite + TS)      |
                    +--------+----------+
                             |
                    HTTP / WebSocket (Socket.io)
                             |
                    +--------v----------+
                    |   Express Server  |
                    |   (Node.js + TS)  |
                    +----+----+----+----+
                         |    |    |
              +----------+    |    +----------+
              |               |               |
     +--------v---+   +------v------+  +------v------+
     | PostgreSQL  |   | OpenAI API  |  | File Store  |
     | (Messages,  |   | (AI Chat)   |  | (Uploads)   |
     |  Users,     |   +-------------+  +-------------+
     |  Rooms)     |
     +-------------+

  Socket.io Event Flow:
  ----------------------
  Client  --[join_room]-->      Server
  Client  --[send_message]-->   Server --[new_message]-->  Room
  Client  --[typing_start]-->   Server --[user_typing]-->  Room
  Client  --[@ai query]-->      Server --[OpenAI]--> Server --[ai_message]--> Room
  Server  --[active_users]-->   Room   (on join/leave)
```

## Quick Start

### With Docker (Recommended)

```bash
# Clone the repository
git clone https://github.com/yourusername/chatstream.git
cd chatstream

# Copy environment file
cp .env.example .env

# Start all services
docker compose up -d

# Application is available at:
#   Client: http://localhost:3000
#   Server: http://localhost:4000
#   PostgreSQL: localhost:5432
```

### Manual Setup

```bash
# Server
cd server
npm install
npm run dev

# Client (in a new terminal)
cd client
npm install
npm run dev
```

## Environment Variables

Create a `.env` file in the project root (see `.env.example`):

| Variable          | Description                    | Default                 |
| ----------------- | ------------------------------ | ----------------------- |
| `PORT`            | Server port                    | `4000`                  |
| `CLIENT_URL`      | Client origin for CORS         | `http://localhost:3000`  |
| `JWT_SECRET`      | Secret key for JWT signing     | `secret`                |
| `DATABASE_URL`    | PostgreSQL connection string   | `postgresql://...`      |
| `OPENAI_API_KEY`  | OpenAI API key for AI assistant| (optional)              |
| `UPLOAD_DIR`      | File upload directory          | `./uploads`             |
| `MAX_FILE_SIZE`   | Maximum upload size in bytes   | `10485760` (10MB)       |

## API Documentation

### Authentication

#### `POST /api/auth/register`
Register a new user account.
```json
{
  "username": "johndoe",
  "password": "securepass123"
}
```
**Response:** `201 Created`
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "id": "user_1234", "username": "johndoe" }
}
```

#### `POST /api/auth/login`
Authenticate and receive a JWT token.
```json
{
  "username": "johndoe",
  "password": "securepass123"
}
```
**Response:** `200 OK`
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "id": "user_1234", "username": "johndoe" }
}
```

### Rooms

#### `GET /api/rooms`
List all available rooms. Requires authentication.

#### `POST /api/rooms`
Create a new chat room.
```json
{
  "name": "general",
  "description": "General discussion",
  "isPrivate": false
}
```

#### `GET /api/rooms/:id`
Get room details including member list.

#### `POST /api/rooms/:id/join`
Join an existing room.

### Messages

#### `GET /api/messages/:roomId`
Retrieve message history for a room. Supports pagination.

| Query Param | Description     | Default |
| ----------- | --------------- | ------- |
| `limit`     | Messages per page | `50`  |
| `before`    | Cursor for pagination | -   |

#### `POST /api/messages/:roomId/upload`
Upload a file to a room. Accepts `multipart/form-data`.

### Socket.io Events

| Event (Client -> Server) | Payload                          | Description            |
| ------------------------ | -------------------------------- | ---------------------- |
| `join_room`              | `roomId: string`                 | Join a chat room       |
| `leave_room`             | `roomId: string`                 | Leave a chat room      |
| `send_message`           | `ChatMessage`                    | Send a message         |
| `typing_start`           | `roomId: string`                 | Start typing indicator |
| `typing_stop`            | `roomId: string`                 | Stop typing indicator  |
| `reaction`               | `{ messageId, roomId, emoji }`   | React to a message     |

| Event (Server -> Client) | Payload                          | Description            |
| ------------------------ | -------------------------------- | ---------------------- |
| `new_message`            | `ChatMessage`                    | New message received   |
| `user_joined`            | `{ userId, username }`           | User joined room       |
| `user_left`              | `{ userId, username }`           | User left room         |
| `active_users`           | `Array<{ userId, username }>`    | Active users list      |
| `user_typing`            | `{ userId, username }`           | User is typing         |
| `user_stop_typing`       | `{ userId }`                     | User stopped typing    |
| `message_reaction`       | `{ messageId, userId, emoji }`   | Reaction added         |

### Health Check

#### `GET /api/health`
```json
{
  "status": "ok",
  "timestamp": "2025-01-15T10:30:00.000Z"
}
```

## Project Structure

```
chatstream/
├── client/                  # React frontend
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── hooks/           # Custom React hooks
│   │   ├── styles/          # CSS styles
│   │   └── App.tsx          # Root component
│   ├── index.html
│   ├── vite.config.ts
│   └── package.json
├── server/                  # Node.js backend
│   ├── src/
│   │   ├── routes/          # Express route handlers
│   │   ├── services/        # Business logic (AI, etc.)
│   │   ├── middleware/       # Express middleware
│   │   ├── socket.ts        # Socket.io event handlers
│   │   └── index.ts         # Server entry point
│   ├── tsconfig.json
│   └── package.json
├── docker-compose.yml
├── .env.example
├── .gitignore
├── LICENSE
└── README.md
```

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Commit your changes: `git commit -m "feat: add your feature"`
4. Push to your branch: `git push origin feat/your-feature`
5. Open a pull request

### Development Guidelines

- Follow the existing code style and TypeScript conventions
- Write meaningful commit messages following [Conventional Commits](https://www.conventionalcommits.org/)
- Add tests for new features when applicable
- Update documentation for API changes

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

---

<p align="center">
  Built with care by the ChatStream team.
</p>
