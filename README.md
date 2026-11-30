# Socketmate Chat Frontend Client

*   **Live Application URL:** [https://socketmate.vercel.app/](https://socketmate.vercel.app/)

This repository houses the frontend client for the Socketmate real-time chat and WebRTC audio/video calling application. It is built as a single-page application using React, Vite, and Tailwind CSS.

## System Architecture

```mermaid
flowchart LR
    Client["React + Vite Client<br/>(httpOnly Cookies + Socket.IO + WebRTC)"]
    Peer["Peer Browser<br/>(WebRTC P2P Media)"]

    subgraph Backend["Node.js / Express Server(s)"]
        API["REST API<br/>(Helmet, Rate Limit, Zod, JWT)"]
        WS["Socket.IO Gateway<br/>(JWT Auth + Rooms + Signaling)"]
    end

    Mongo[("MongoDB<br/>(Indexed Messages, Users, RefreshTokens)")]
    Redis[("Redis<br/>(Socket.IO Pub/Sub + Online Presence)")]
    Cloud["Cloudinary<br/>(Avatars & Attachments)"]
    Email["Brevo / Nodemailer<br/>(Password Reset)"]

    Client -->|"HTTPS REST (withCredentials)"| API
    Client <-->|"WSS Real-Time & Signaling"| WS
    Client <-->|"Direct P2P Audio/Video/Screen"| Peer
    API --> Mongo
    API --> Cloud
    API --> Email
    WS --> Mongo
    WS <--> Redis
```

## Features

- **Real-Time Private Messaging**: Send and receive private text messages instantly.
- **WebRTC Audio/Video Calling**: Native peer-to-peer calling featuring real-time signaling via WebSockets.
- **Media Device Configuration**: Custom preferences selector for camera and microphone inputs inside Settings.
- **Profile Customization**: Live updating display name and custom avatar uploads (with avatar deletion support).
- **Session Persistence**: Persistent session states using JSON Web Tokens (JWT) stored in LocalStorage.

## Tech Stack

- **Framework**: React (v19)
- **Build System**: Vite (v6)
- **Styling**: Tailwind CSS
- **WS Client**: Socket.io Client
- **Routing**: React Router DOM (v7)

## Getting Started

### Prerequisites
Ensure Node.js (v18+) is installed.

### Setup and Installation

1. Clone the repository and navigate to the directory:
   ```bash
   cd chatFront
   ```
2. Install the required packages:
   ```bash
   npm install
   ```
3. Configure your local environment in a `.env` file at the root of `chatFront/`:
   ```env
   VITE_API_URL=http://localhost:3000
   ```
4. Launch the local development server:
   ```bash
   npm run dev
   ```

## Detailed Documentation
For complete technical details, API listings, and project architecture configurations, refer to [DOCUMENTATION.md](DOCUMENTATION.md).
