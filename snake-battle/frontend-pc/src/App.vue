<template>
  <div class="cyber-container">
    <!-- Navbar Top -->
    <header class="navbar">
      <div class="logo">
        <span class="logo-icon">🟢</span>
        <span class="logo-text">SNAKECONNECT</span>
      </div>

      <div class="nav-links">
        <span class="nav-item active">LOBBY</span>
        <span class="nav-item">LEADERBOARD</span>
        <span class="nav-item">SETTINGS</span>
      </div>

      <div class="session-badge">
        <span class="lbl">SESSION ID</span>
        <span class="val">{{ sessionId || 'SNK-2024' }}</span>
      </div>
    </header>

    <!-- 1. LOBBY SCREEN -->
    <main v-if="gameState === 'LOBBY'" class="lobby-grid">
      <!-- Rules Panel -->
      <div class="panel rules-panel">
        <div class="panel-tag">PROTOCOL PARAMETERS</div>
        <h2>GAME RULES</h2>
        
        <div class="rule-card">
          <div class="icon">🔲</div>
          <div>
            <div class="rule-title">ENVIRONMENT</div>
            <div class="rule-desc">Classic 20x20 Grid Engine</div>
          </div>
        </div>

        <div class="rule-card">
          <div class="icon">👥</div>
          <div>
            <div class="rule-title">SYNCHRONICITY</div>
            <div class="rule-desc">Dual Player Combat (1v1)</div>
          </div>
        </div>

        <div class="rule-card">
          <div class="icon">🏆</div>
          <div>
            <div class="rule-title">OBJECTIVE</div>
            <div class="rule-desc">First to reach max points wins</div>
          </div>
        </div>

        <div class="p2p-status">
          <span class="shield">🛡️</span> SECURE P2P CONNECTION ACTIVE
        </div>
      </div>

      <!-- Main QR Frame -->
      <div class="panel qr-panel">
        <div class="qr-target-box">
          <div class="qr-bg">
            <qrcode-vue v-if="mobileUrl" :value="mobileUrl" :size="200" level="H" render-as="svg" />
          </div>
          <h3>SCANNEZ POUR REJOINDRE</h3>
          <p>Ouvrez votre caméra pour synchroniser</p>
        </div>

        <div class="operators-bar">
          <span class="dot">●</span>
          <span>{{ players.length }}/2 WAITING FOR OPERATORS...</span>
        </div>
      </div>

      <!-- Telemetry Panel -->
      <div class="panel telemetry-panel">
        <div class="panel-tag">LATENCY (MS)</div>
        <div class="bars">
          <div class="bar" style="height: 40%"></div>
          <div class="bar" style="height: 60%"></div>
          <div class="bar" style="height: 80%"></div>
          <div class="bar active" style="height: 100%"></div>
        </div>
        <div class="encryption">
          <span>ENCRYPTION</span>
          <strong>AES-256</strong>
        </div>
      </div>
    </main>

    <!-- 2. PLAYING ARENA SCREEN -->
    <main v-else-if="gameState === 'PLAYING'" class="arena-layout">
      <!-- Left Cyber Stats -->
      <div class="side-hud left-hud">
        <div class="hud-box">
          <span class="lbl">SECTOR</span>
          <span class="val">GRID-09X</span>
        </div>

        <div class="player-card p1-card">
          <div class="p-info">
            <span class="p-name">PLAYER_01 // HOST</span>
            <span class="p-score">{{ getPlayerScore('GREEN') }}</span>
          </div>
        </div>
      </div>

      <!-- Grid Frame -->
      <div class="grid-wrapper">
        <div class="timer-badge">
          <span>TIME REMAINING</span>
          <div class="time">01:44</div>
        </div>

        <div class="grid-container">
          <div 
            v-for="cell in 400" 
            :key="cell" 
            class="cell"
            :class="getCellClass((cell - 1) % 20, Math.floor((cell - 1) / 20))"
          ></div>
        </div>
      </div>

      <!-- Right Cyber Stats -->
      <div class="side-hud right-hud">
        <div class="hud-box">
          <span class="lbl">LATENCY</span>
          <span class="val">14MS</span>
        </div>

        <div class="player-card p2-card">
          <div class="p-info">
            <span class="p-name">GUEST_492 // OPPONENT</span>
            <span class="p-score">{{ getPlayerScore('BLUE') }}</span>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { io } from 'socket.io-client';
import QrcodeVue from 'qrcode.vue';

const HOST_IP = import.meta.env.VITE_HOST_IP || window.location.hostname;
const socket = io(`http://${HOST_IP}:3000`);

const sessionId = ref('');
const gameState = ref('LOBBY');
const players = ref([]);
const mobileUrl = ref('');
const gameData = ref({ snakes: {}, food: { x: -1, y: -1 } });

onMounted(() => {
  socket.emit('create_session');

  socket.on('session_created', (data) => {
    sessionId.value = data.sessionId;
    mobileUrl.value = `http://${HOST_IP}:8081?room=${data.sessionId}`;
  });

  socket.on('lobby_update', (data) => {
    players.value = data.players;
  });

  socket.on('game_started', () => {
    gameState.value = 'PLAYING';
  });

  socket.on('game_tick', (data) => {
    gameData.value = data;
    players.value = data.players;
  });
});

function getPlayerScore(color) {
  const p = players.value.find(item => item.color === color);
  return p ? String(p.score).padStart(2, '0') : '00';
}

function getCellClass(x, y) {
  if (gameData.value.food.x === x && gameData.value.food.y === y) return 'food';
  for (const pid in gameData.value.snakes) {
    const snake = gameData.value.snakes[pid];
    for (const seg of snake.body) {
      if (seg.x === x && seg.y === y) return snake.color.toLowerCase();
    }
  }
  return '';
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;700&display=swap');

.cyber-container {
  background: #080d09;
  color: #00ff66;
  font-family: 'Chakra Petch', monospace;
  min-height: 100vh;
  padding: 20px 40px;
  box-sizing: border-box;
}

/* Header */
.navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #1a3322;
  padding-bottom: 15px;
}
.logo-text { font-size: 1.4rem; font-weight: bold; letter-spacing: 2px; }
.nav-links { display: flex; gap: 30px; }
.nav-item { color: #3a6646; cursor: pointer; font-size: 0.9rem; }
.nav-item.active { color: #00ff66; border-bottom: 2px solid #00ff66; padding-bottom: 4px; }
.session-badge .lbl { font-size: 0.7rem; color: #3a6646; display: block; }
.session-badge .val { color: #00ff66; font-weight: bold; }

/* Lobby Grid Layout */
.lobby-grid {
  display: grid;
  grid-template-columns: 320px 1fr 240px;
  gap: 30px;
  margin-top: 40px;
  align-items: center;
}

.panel {
  background: #0d1710;
  border: 1px solid #1a3322;
  border-radius: 12px;
  padding: 24px;
}

.panel-tag { font-size: 0.75rem; color: #00ff66; opacity: 0.7; letter-spacing: 1px; margin-bottom: 10px; }

/* Rules Panel */
.rule-card {
  display: flex;
  gap: 15px;
  background: #122117;
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 12px;
}
.rule-title { font-size: 0.7rem; color: #4e805b; }
.rule-desc { font-size: 0.85rem; color: #fff; }

/* QR Panel */
.qr-panel { text-align: center; border: 1px solid #00ff66; box-shadow: 0 0 25px rgba(0,255,102,0.1); }
.qr-bg { background: #fff; padding: 15px; display: inline-block; border-radius: 10px; margin-bottom: 15px; }
.operators-bar {
  background: #050a06;
  border-radius: 20px;
  padding: 8px 16px;
  display: inline-flex;
  gap: 10px;
  margin-top: 20px;
  font-size: 0.85rem;
}

/* Arena Grid */
.arena-layout { display: flex; justify-content: space-between; align-items: center; margin-top: 20px; }
.grid-container {
  display: grid;
  grid-template-columns: repeat(20, 24px);
  grid-template-rows: repeat(20, 24px);
  gap: 2px;
  background: #050a06;
  padding: 10px;
  border: 2px solid #1a3322;
  border-radius: 8px;
  box-shadow: 0 0 30px rgba(0,0,0,0.8);
}
.cell { background: #0d1710; border-radius: 2px; }
.cell.green { background: #00ff66 !important; box-shadow: 0 0 8px #00ff66; }
.cell.blue { background: #00e5ff !important; box-shadow: 0 0 8px #00e5ff; }
.cell.food { background: #ff2a6d !important; border-radius: 50%; box-shadow: 0 0 10px #ff2a6d; }
.timer-badge { text-align: center; margin-bottom: 10px; color: #ff2a6d; font-size: 1.5rem; font-weight: bold; }
</style>