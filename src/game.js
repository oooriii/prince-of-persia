import { TOTAL_GAME_SECONDS } from './constants.js';
import { LEVELS } from './levels.js';
import { WorldState } from './entities.js';
import { Renderer } from './renderer.js';
import { sound } from './audio.js';

const canvas = document.getElementById('game-canvas');
const renderer = new Renderer(canvas);

// UI Elements
const overlayTitle = document.getElementById('overlay-title');
const overlayState = document.getElementById('overlay-state');
const stateIcon = document.getElementById('state-icon');
const stateTitle = document.getElementById('state-title');
const stateDesc = document.getElementById('state-desc');
const stateStats = document.getElementById('state-stats');
const btnStatePrimary = document.getElementById('btn-state-primary');
const btnStateSecondary = document.getElementById('btn-state-secondary');

const btnStart = document.getElementById('btn-start');
const btnTitleHelp = document.getElementById('btn-title-help');
const btnRestart = document.getElementById('btn-restart');
const btnMute = document.getElementById('btn-mute');
const btnHelp = document.getElementById('btn-help');
const btnCloseHelp = document.getElementById('btn-close-help');
const helpDialog = document.getElementById('help-dialog');
const levelSelect = document.getElementById('level-select');

// Game state
let mode = 'title'; // title, playing, dead, levelclear, victory, timeout
let currentLevelIndex = 0;
let world = new WorldState(LEVELS[0]);
let remainingSeconds = TOTAL_GAME_SECONDS;
let deathDelay = 0;
let lastTime = 0;

// Input state (keyboard + touch)
const held = {
  left: false,
  right: false,
  up: false,
  down: false,
  careful: false,
  attack: false,
  parry: false,
};

const pressedQueue = {
  up: false,
  down: false,
  careful: false,
  attack: false,
  parry: false,
};

function mapKeyToAction(code) {
  switch (code) {
    case 'ArrowLeft':
    case 'KeyA':
      return 'left';
    case 'ArrowRight':
    case 'KeyD':
      return 'right';
    case 'ArrowUp':
    case 'KeyW':
    case 'Space':
      return 'up';
    case 'ArrowDown':
    case 'KeyS':
      return 'down';
    case 'ShiftLeft':
    case 'ShiftRight':
      return 'careful';
    case 'KeyF':
    case 'KeyJ':
    case 'ControlLeft':
    case 'ControlRight':
      return 'attack';
    case 'KeyK':
      return 'parry';
    default:
      return null;
  }
}

window.addEventListener('keydown', (e) => {
  if (helpDialog.open) {
    if (e.code === 'Escape') helpDialog.close();
    return;
  }

  if (e.code === 'KeyM') {
    toggleMute();
    return;
  }
  if (e.code === 'KeyH') {
    openHelp();
    return;
  }
  if (e.code === 'KeyR' && mode !== 'title') {
    restartCurrentLevel();
    return;
  }
  if (e.code === 'Enter' && mode !== 'playing') {
    if (mode === 'title') startGame(currentLevelIndex);
    else btnStatePrimary.click();
    return;
  }

  const action = mapKeyToAction(e.code);
  if (!action) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  if (!held[action] && action in pressedQueue) {
    pressedQueue[action] = true;
  }
  held[action] = true;
});

window.addEventListener('keyup', (e) => {
  const action = mapKeyToAction(e.code);
  if (action) held[action] = false;
});

window.addEventListener('blur', () => {
  for (const k of Object.keys(held)) held[k] = false;
});

// Touch buttons
document.querySelectorAll('.touch-btn').forEach((btn) => {
  const action = btn.dataset.action;
  const press = (e) => {
    e.preventDefault();
    sound.init();
    if (!held[action] && action in pressedQueue) pressedQueue[action] = true;
    held[action] = true;
    btn.classList.add('active');
  };
  const release = (e) => {
    e.preventDefault();
    held[action] = false;
    btn.classList.remove('active');
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('pointerleave', release);
});

// Toolbar & Overlay Buttons
function toggleMute() {
  const muted = sound.toggleMute();
  btnMute.setAttribute('aria-pressed', String(muted));
  btnMute.textContent = muted ? '🔇 Silenci' : '🔊 So';
}

function openHelp() {
  if (!helpDialog.open) helpDialog.showModal();
}

btnMute.addEventListener('click', toggleMute);
btnHelp.addEventListener('click', openHelp);
btnTitleHelp.addEventListener('click', openHelp);
btnCloseHelp.addEventListener('click', () => helpDialog.close());
helpDialog.addEventListener('click', (e) => {
  if (e.target === helpDialog) helpDialog.close();
});

btnStart.addEventListener('click', () => {
  sound.init();
  startGame(Number(levelSelect.value) || 0, true);
});

btnRestart.addEventListener('click', () => {
  sound.init();
  if (mode === 'title') {
    startGame(Number(levelSelect.value) || 0, true);
  } else {
    restartCurrentLevel();
  }
});

levelSelect.addEventListener('change', () => {
  sound.init();
  const idx = Number(levelSelect.value);
  startGame(idx, idx === 0);
});

btnStateSecondary.addEventListener('click', () => {
  showTitle();
});

function showTitle() {
  mode = 'title';
  overlayState.hidden = true;
  overlayTitle.hidden = false;
}

function startGame(levelIdx, resetTimer = false, carryHp = null, carryMaxHp = null) {
  currentLevelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIdx));
  levelSelect.value = String(currentLevelIndex);
  if (resetTimer) remainingSeconds = TOTAL_GAME_SECONDS;
  world = new WorldState(LEVELS[currentLevelIndex], carryHp, carryMaxHp);
  deathDelay = 0;
  mode = 'playing';
  overlayTitle.hidden = true;
  overlayState.hidden = true;
  canvas.focus();
}

function restartCurrentLevel() {
  startGame(currentLevelIndex, false, null, world.prince.maxHp);
}

function formatTime(secs) {
  const m = Math.floor(Math.max(0, secs) / 60);
  const s = Math.floor(Math.max(0, secs) % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function showStateOverlay({ icon, title, desc, stats = [], primaryLabel, onPrimary }) {
  stateIcon.textContent = icon;
  stateTitle.textContent = title;
  stateDesc.textContent = desc;
  stateStats.innerHTML = '';
  for (const st of stats) {
    const pill = document.createElement('span');
    pill.className = 'stat-pill';
    pill.textContent = st;
    stateStats.appendChild(pill);
  }
  btnStatePrimary.textContent = primaryLabel;
  btnStatePrimary.onclick = () => {
    sound.init();
    onPrimary();
  };
  overlayState.hidden = false;
}

function stepGame(dt) {
  if (mode !== 'playing') return;

  // Countdown classic 60-minute hourglass
  remainingSeconds -= dt;
  if (remainingSeconds <= 0) {
    remainingSeconds = 0;
    mode = 'timeout';
    sound.death();
    showStateOverlay({
      icon: '⏳',
      title: 'S\'HA ACABAT EL TEMPS',
      desc: 'El rellotge de sorra s\'ha buidat i el Gran Visir ha pres el tron.',
      stats: [`Nivell assolit: ${currentLevelIndex + 1} / ${LEVELS.length}`],
      primaryLabel: 'Tornar a intentar-ho',
      onPrimary: () => startGame(0, true),
    });
    return;
  }

  const frameInput = {
    left: held.left,
    right: held.right,
    up: held.up,
    down: held.down,
    careful: held.careful,
    attack: held.attack,
    parry: held.parry,
    upPressed: pressedQueue.up,
    downPressed: pressedQueue.down,
    carefulPressed: pressedQueue.careful,
    attackPressed: pressedQueue.attack,
    parryPressed: pressedQueue.parry,
  };
  pressedQueue.up = false;
  pressedQueue.down = false;
  pressedQueue.careful = false;
  pressedQueue.attack = false;
  pressedQueue.parry = false;

  world.update(dt, frameInput);

  // Check Prince death
  if (!world.prince.alive) {
    deathDelay += dt;
    if (deathDelay >= 1.25) {
      mode = 'dead';
      showStateOverlay({
        icon: '☠',
        title: 'HAS CAIGUT',
        desc: world.prince.deathReason || 'Les masmorres no perdonen cap error.',
        stats: [
          `Nivell ${currentLevelIndex + 1}`,
          `Temps restant: ${formatTime(remainingSeconds)}`,
        ],
        primaryLabel: '↺ Reintentar nivell (Enter)',
        onPrimary: () => restartCurrentLevel(),
      });
    }
    return;
  }

  // Check Level Cleared
  if (world.levelCleared) {
    const isFinal = currentLevelIndex >= LEVELS.length - 1;
    if (isFinal) {
      mode = 'victory';
      const elapsed = TOTAL_GAME_SECONDS - remainingSeconds;
      showStateOverlay({
        icon: '✦ ♛ ✦',
        title: 'VICTÒRIA REIAL!',
        desc: 'Has derrotat la guàrdia del Gran Visir, superat totes les trampes del palau i alliberat la Cambra Reial!',
        stats: [
          `Temps emprat: ${formatTime(elapsed)}`,
          `Vida màxima: ${world.prince.maxHp} ♥`,
          'Tots els nivells completats',
        ],
        primaryLabel: '▶ Jugar de nou',
        onPrimary: () => startGame(0, true),
      });
    } else {
      mode = 'levelclear';
      const nextIdx = currentLevelIndex + 1;
      const savedHp = world.prince.hp;
      const savedMaxHp = world.prince.maxHp;
      showStateOverlay({
        icon: '✦ ☽ ✦',
        title: 'NIVELL COMPLETAT!',
        desc: `Prepareu-vos per a: ${LEVELS[nextIdx].name}`,
        stats: [
          `Temps restant: ${formatTime(remainingSeconds)}`,
          `Salut: ${savedHp} / ${savedMaxHp} ♥`,
        ],
        primaryLabel: 'Següent nivell ▶',
        onPrimary: () => startGame(nextIdx, false, savedHp, savedMaxHp),
      });
    }
  }
}

function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const rawDt = Math.min(0.05, (timestamp - lastTime) / 1000);
  lastTime = timestamp;

  // Fixed substeps for rock-solid collision physics
  const step = 1 / 60;
  let acc = rawDt;
  while (acc > 0.0001) {
    const dt = Math.min(step, acc);
    stepGame(dt);
    acc -= dt;
  }

  renderer.render(world, remainingSeconds, rawDt);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
