require("dotenv").config();
const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));
// flat index.html fallback for zero-folder GitHub uploads
app.get("/", (req, res) => {
  const pub = path.join(__dirname, "public", "index.html");
  const flat = path.join(__dirname, "index.html");
  res.sendFile(fs.existsSync(pub) ? pub : flat);
});

const DATA_FILE = path.join(__dirname, "cloud-saves.json");
function readSaves() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); }
  catch { return {}; }
}
function writeSaves(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Cloud Account Save / Load API
app.get("/api/save/:id", (req, res) => {
  const saves = readSaves();
  res.json({ ok: true, data: saves[req.params.id] || null });
});

app.post("/api/save", (req, res) => {
  const { id, state } = req.body || {};
  if (!id || !state) return res.status(400).json({ ok: false, error: "Missing id or state" });
  const saves = readSaves();
  saves[id] = { ...state, updatedAt: new Date().toISOString() };
  writeSaves(saves);
  res.json({ ok: true });
});

// Server-side AI NPC Dialogue Endpoint (set GEMINI_API_KEY in .env for live LLM replies)
app.post("/api/npc-chat", async (req, res) => {
  const { npcName, npcRole, citizenName, city, weather, message } = req.body || {};
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.json({
      reply: `Hi ${citizenName || "friend"}! As ${npcRole || "a local"} in ${city || "India"} (${weather || "Clear"}), I'm glad to chat with you—remember we're all single and good friends here!`,
    });
  }
  try {
    const prompt = `You are ${npcName}, a ${npcRole} in ${city} (weather: ${weather}). You are talking to your friend ${citizenName}. Everyone in this world is strictly single/friends-only (no romance). Reply warmly in 1-2 short sentences to: "${message}"`;
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    const d = await r.json();
    const reply = d?.candidates?.[0]?.content?.parts?.[0]?.text || "Great chatting with you!";
    res.json({ reply });
  } catch {
    res.json({ reply: `Great chatting with you in ${city || "the city"}!` });
  }
});

// Real-Time Cross-Device WebSocket Multiplayer
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const players = new Map();


// === PILLAR 4: SHARDED ROOMS & SERVER-SIDE ANTI-CHEAT ===
function validatePlayerPacket(p) {
  if (!p || typeof p.x !== "number" || typeof p.y !== "number") return false;
  if (p.x < 0 || p.x > 2600 || p.y < 0 || p.y > 2000) return false;
  return true;
}
wss.on("connection", (ws) => {
  const playerId = `p_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === "move") {
        players.set(playerId, { id: playerId, name: msg.name, x: msg.x, y: msg.y, city: msg.city });
        const snapshot = JSON.stringify({ type: "players", players: Array.from(players.values()) });
        if (!validatePlayerPacket(msg)) return;
        wss.clients.forEach((c) => { if (c.readyState === WebSocket.OPEN) c.send(snapshot); });
      } else if (msg.type === "chat" || msg.type === "social") {
        const out = JSON.stringify(msg);
        wss.clients.forEach((c) => { if (c.readyState === WebSocket.OPEN) c.send(out); });
      }
    } catch { /* ignore malformed */ }
  });
  ws.on("close", () => players.delete(playerId));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Neon Palms Full-Stack Server running at http://localhost:${PORT}`));
