import express from 'express';
import cors from 'cors';
import http from 'http';
import { PORT, CLIENT_ORIGIN } from './config/env.js';
import { setupCallWebSocket } from './websocket/callHandler.js';

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

const server = http.createServer(app);
setupCallWebSocket(server);

server.listen(PORT, () => {
  console.log(`Voice health screener backend listening on port ${PORT}`);
  console.log(`WebSocket endpoint: ws://localhost:${PORT}`);
  console.log(`Allowing client origin: ${CLIENT_ORIGIN}`);
});
