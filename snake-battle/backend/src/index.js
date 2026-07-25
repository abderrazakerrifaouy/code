import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors());

const server = createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

const sessions = {};

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // 1. Host (PC) creates a room
  socket.on('create_session', () => {
    const sessionId = Math.random().toString(36).substring(2, 8).toUpperCase();
    sessions[sessionId] = {
      hostSocketId: socket.id,
      players: [],
      gameState: 'LOBBY',
      snakes: {},
      food: { x: 10, y: 10 },
      interval: null
    };
    socket.join(sessionId);
    socket.emit('session_created', { sessionId });
  });

  // 2. Mobile Player joins room
  socket.on('join_session', ({ sessionId }) => {
    const session = sessions[sessionId];
    if (!session) {
      return socket.emit('error_message', 'الجلسة غير موجودة!');
    }
    if (session.players.length >= 2) {
      return socket.emit('error_message', 'الغرفة ممتلئة باللاعبين!');
    }

    const color = session.players.length === 0 ? 'GREEN' : 'BLUE';
    const player = { id: socket.id, color, isReady: false, score: 0 };
    session.players.push(player);
    socket.join(sessionId);

    socket.emit('joined_successfully', { color, playerId: socket.id });

    io.to(session.hostSocketId).emit('lobby_update', {
      playersCount: session.players.length,
      players: session.players
    });
  });

  // 3. Player hits Start / Ready
  socket.on('player_ready', ({ sessionId }) => {
    const session = sessions[sessionId];
    if (!session) return;

    const player = session.players.find(p => p.id === socket.id);
    if (player) {
      player.isReady = true;
      io.to(session.hostSocketId).emit('lobby_update', {
        playersCount: session.players.length,
        players: session.players
      });

      if (session.players.length === 2 && session.players.every(p => p.isReady)) {
        startGame(sessionId);
      }
    }
  });

  // 4. Direction Control Input
  socket.on('send_direction', ({ sessionId, direction }) => {
    const session = sessions[sessionId];
    if (session && session.snakes[socket.id]) {
      const snake = session.snakes[socket.id];
      const opposites = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' };
      // Prevent 180 reverse
      if (opposites[direction] !== snake.currentDirection) {
        snake.nextDirection = direction;
      }
    }
  });

  // 5. Replay Request
  socket.on('replay_game', ({ sessionId }) => {
    const session = sessions[sessionId];
    if (session) {
      clearInterval(session.interval);
      session.players.forEach(p => p.score = 0);
      startGame(sessionId);
    }
  });

  // 6. Handle Disconnect
  socket.on('disconnect', () => {
    for (const sid in sessions) {
      const session = sessions[sid];
      if (session.hostSocketId === socket.id) {
        clearInterval(session.interval);
        delete sessions[sid];
      } else {
        const index = session.players.findIndex(p => p.id === socket.id);
        if (index !== -1) {
          session.players.splice(index, 1);
          clearInterval(session.interval);
          session.gameState = 'GAME_OVER';
          io.to(session.hostSocketId).emit('player_disconnected', {
            message: 'انقطع اتصال أحد اللاعبين! فاز الطرف الآخر.'
          });
        }
      }
    }
  });
});

function startGame(sessionId) {
  const session = sessions[sessionId];
  session.gameState = 'PLAYING';

  const [p1, p2] = session.players;
  session.snakes[p1.id] = {
    body: [{ x: 3, y: 3 }, { x: 2, y: 3 }],
    currentDirection: 'RIGHT',
    nextDirection: 'RIGHT',
    color: p1.color
  };
  session.snakes[p2.id] = {
    body: [{ x: 16, y: 16 }, { x: 17, y: 16 }],
    currentDirection: 'LEFT',
    nextDirection: 'LEFT',
    color: p2.color
  };

  io.to(sessionId).emit('game_started');

  // Game Loop - 100ms
  session.interval = setInterval(() => {
    updateGame(sessionId);
  }, 200);
}

function updateGame(sessionId) {
  const session = sessions[sessionId];
  if (!session || session.gameState !== 'PLAYING') return;

  Object.keys(session.snakes).forEach((playerId) => {
    const snake = session.snakes[playerId];
    snake.currentDirection = snake.nextDirection;

    const head = { ...snake.body[0] };
    if (snake.currentDirection === 'UP') head.y -= 1;
    if (snake.currentDirection === 'DOWN') head.y += 1;
    if (snake.currentDirection === 'LEFT') head.x -= 1;
    if (snake.currentDirection === 'RIGHT') head.x += 1;

    // Check Wall or Self Collision -> Reset Score to 0
    let hasCollided = head.x < 0 || head.x >= 20 || head.y < 0 || head.y >= 20;
    
    // Check Body Collision
    for (const segment of snake.body) {
      if (segment.x === head.x && segment.y === head.y) {
        hasCollided = true;
        break;
      }
    }

    if (hasCollided) {
      session.players.find(p => p.id === playerId).score = 0;
      head.x = Math.floor(Math.random() * 16) + 2;
      head.y = Math.floor(Math.random() * 16) + 2;
      snake.body = [head];
    } else {
      snake.body.unshift(head);
    }

    // Check Food Collection
    if (head.x === session.food.x && head.y === session.food.y) {
      session.players.find(p => p.id === playerId).score += 1;
      session.food = {
        x: Math.floor(Math.random() * 20),
        y: Math.floor(Math.random() * 20)
      };
    } else {
      if (!hasCollided) snake.body.pop();
    }
  });

  io.to(session.hostSocketId).emit('game_tick', {
    snakes: session.snakes,
    food: session.food,
    players: session.players
  });
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server listening on 0.0.0.0:${PORT}`));