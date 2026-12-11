# Neon Palms — Full-Stack 3D/2D Living World

This package contains the complete browser frontend (`public/index.html`) paired with a **Node.js + WebSocket multiplayer, cloud-save, and AI NPC server** (`server.js`).

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. *(Optional)* Create a `.env` file with your Gemini API key for live LLM NPC conversations:
   ```env
   GEMINI_API_KEY=your_key_here
   PORT=3000
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open `http://localhost:3000` in your browser (or share your deployed URL across devices for live cross-device multiplayer and cloud saves!).

## Custom Studio 3D Models & Audio
Drop `.glb` character/vehicle models into `public/assets/models/` and `.mp3` regional radio tracks into `public/assets/audio/` to extend the Three.js `GLTFLoader` and Web Audio playback.
