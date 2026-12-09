# Nex-Meet

**Nex-Meet** is a real-time video conferencing web application that allows users to connect, communicate, and collaborate through video calls, audio, screen sharing, and live chat.

Built using React, Node.js, Express, Socket.IO, and WebRTC, Nex-Meet provides a platform for interactive online meetings with real-time communication.

## Features

- **User Authentication:** User registration and login functionality.
- **Real-Time Video Conferencing:** Connect multiple participants in a meeting.
- **Audio Controls:** Enable or disable your microphone during a meeting.
- **Camera Controls:** Turn your camera on or off whenever needed.
- **Screen Sharing:** Share your screen with other meeting participants.
- **Real-Time Chat:** Exchange messages with participants during meetings.
- **Participant Information:** Display participant usernames and socket IDs.
- **Dynamic Participant Management:** Handle users joining and leaving meetings.
- **Meeting Controls:** Easily manage video, audio, screen sharing, chat, and meeting exit.
- **Responsive Meeting Interface:** A dark-themed interface designed for video conferencing.

## Tech Stack

### Frontend
- React.js
- JavaScript
- Material UI (MUI)
- CSS
- Socket.IO Client
- Axios
- React Router

### Backend
- Node.js
- Express.js
- Socket.IO
- MongoDB
- Mongoose

### Real-Time Communication
- WebRTC
- STUN Server
- Socket.IO for signaling

## How It Works

Nex-Meet uses WebRTC to establish peer-to-peer audio and video connections between participants.

Socket.IO handles real-time signaling and communication, allowing participants to exchange the information required to establish WebRTC connections.

The application follows a peer-to-peer mesh architecture, where participants establish individual connections with other participants in the meeting.

## Project Setup

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd zoom-clone
```

### 2. Install Dependencies

Install the frontend and backend dependencies in their respective project directories:

```bash
npm install
```

### 3. Environment Configuration

Configure your environment variables for the backend, including your MongoDB connection string and other required credentials.

Keep sensitive credentials in environment files and never commit them to GitHub.

### 4. Start the Backend

Navigate to the backend directory and run the development or start command configured in its `package.json`.

### 5. Start the Frontend

Navigate to the frontend directory and run:

```bash
npm run dev
```

Open the local URL displayed in your terminal to access Nex-Meet.

## Future Improvements

- TURN server integration for improved connectivity across restrictive networks.
- Responsive interface for mobile devices.
- Participant microphone and camera status indicators.
- Meeting notifications when participants join or leave.
- Improved connection recovery and error handling.
- Enhanced meeting security and access control.

## Project Goal

The goal of Nex-Meet is to understand and implement real-time communication technologies by building a functional video conferencing application using modern web development tools.

---

**Nex-Meet** – Connect. Communicate. Collaborate.
