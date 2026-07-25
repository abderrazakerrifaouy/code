<template>
  <div class="mobile-cyber-app">
    <!-- Header -->
    <header class="top-bar">
      <div class="brand">🟢 Controller</div>
      <div class="profile-icon">👤</div>
    </header>

    <!-- 1. CONNECTION / READY SCREEN -->
    <div v-if="!isGameStarted" class="screen-container">
      <div class="connect-card">
        <div class="status-dot"></div>
        <div class="connect-title">CONNECTÉ EN TANT QUE JOUEUR 1</div>
        <p class="subtitle">Préparez-vous. La partie va commencer dès que l'arène est pleine.</p>
      </div>

      <button class="cyber-btn start-btn" :class="{ ready: isReady }" @click="sendReady">
        <span class="play-icon">▶</span>
        <span class="btn-text">{{ isReady ? 'EN ATTENTE...' : 'PRÊT / START' }}</span>
      </button>

      <div class="lobby-slots">
        <div class="slot active">
          <span>👤 MOI</span>
          <strong>SnakeMaster</strong>
        </div>
        <div class="slot empty">
          <span>👤 VIDE</span>
          <strong>En attente...</strong>
        </div>
      </div>
    </div>

    <!-- 2. GAME CONTROLLER DPAD -->
    <div v-else class="screen-container">
      <div class="player-hud">
        <div class="p-badge">
          <span class="dot">●</span> ACTIVE PLAYER: {{ myColor }}
        </div>
        <div class="p-score">SCORE: 0012</div>
      </div>

      <!-- Cyber D-PAD Controls -->
      <div class="dpad-container">
        <button class="d-btn up" @click="sendDir('UP')">▲</button>
        <div class="d-row">
          <button class="d-btn left" @click="sendDir('LEFT')">◀</button>
          <div class="center-knob"></div>
          <button class="d-btn right" @click="sendDir('RIGHT')">▶</button>
        </div>
        <button class="d-btn down" @click="sendDir('DOWN')">▼</button>
      </div>

      <!-- Touch Swipe Control Area -->
      <div class="swipe-area">
        <span>‹ SWIPE TO STEER ›</span>
      </div>
    </div>

    <!-- Bottom Navigation Bar -->
    <footer class="bottom-nav">
      <div class="nav-btn active">🎮 PLAY</div>
      <div class="nav-btn">👥 LOBBY</div>
      <div class="nav-btn">🏆 RANKS</div>
    </footer>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { io } from 'socket.io-client';

const HOST_IP = window.location.hostname;
const socket = io(`http://${HOST_IP}:3000`);

const roomId = ref('');
const isReady = ref(false);
const isGameStarted = ref(false);
const myColor = ref('GREEN');

onMounted(() => {
  const params = new URLSearchParams(window.location.search);
  if (params.has('room')) {
    roomId.value = params.get('room');
    socket.emit('join_session', { sessionId: roomId.value });
  }

  socket.on('joined_successfully', (data) => {
    myColor.value = data.color;
  });

  socket.on('game_started', () => {
    isGameStarted.value = true;
  });
});

function sendReady() {
  isReady.value = true;
  socket.emit('player_ready', { sessionId: roomId.value });
}

function sendDir(direction) {
  socket.emit('send_direction', { sessionId: roomId.value, direction });
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;700&display=swap');

.mobile-cyber-app {
  background: #080d09;
  color: #00ff66;
  font-family: 'Chakra Petch', sans-serif;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 20px;
  box-sizing: border-box;
}

.top-bar { display: flex; justify-content: space-between; align-items: center; }

/* Connect Card */
.connect-card {
  background: #0d1710;
  border: 1px solid #1a3322;
  border-radius: 12px;
  padding: 20px;
  text-align: center;
  margin-top: 20px;
}
.connect-title { font-size: 0.85rem; font-weight: bold; letter-spacing: 1px; }
.subtitle { color: #4e805b; font-size: 0.75rem; margin-top: 8px; }

/* Start Button */
.cyber-btn {
  width: 100%;
  background: #122416;
  border: 2px solid #00ff66;
  color: #00ff66;
  border-radius: 16px;
  padding: 30px;
  margin: 30px 0;
  cursor: pointer;
  box-shadow: 0 0 15px rgba(0, 255, 102, 0.2);
}
.cyber-btn.ready { background: #00ff66; color: #000; }
.play-icon { font-size: 2rem; display: block; margin-bottom: 5px; }

/* D-PAD Controls */
.dpad-container { display: flex; flex-direction: column; align-items: center; margin: 30px 0; }
.d-row { display: flex; gap: 20px; align-items: center; margin: 10px 0; }
.d-btn {
  width: 75px;
  height: 75px;
  background: #122117;
  border: 1px solid #1a3322;
  color: #00ff66;
  border-radius: 12px;
  font-size: 1.5rem;
  box-shadow: 0 4px 0 #070d08;
}
.d-btn:active { transform: translateY(4px); box-shadow: none; }
.center-knob { width: 20px; height: 20px; background: #1a3322; border-radius: 50%; }

/* Swipe Area */
.swipe-area {
  background: #0d1710;
  border: 1px border #1a3322;
  border-radius: 12px;
  padding: 18px;
  text-align: center;
  color: #3a6646;
  font-size: 0.8rem;
}

/* Bottom Nav */
.bottom-nav { display: flex; justify-content: space-around; border-top: 1px solid #1a3322; padding-top: 15px; }
.nav-btn { color: #3a6646; font-size: 0.8rem; }
.nav-btn.active { color: #00ff66; }
</style>