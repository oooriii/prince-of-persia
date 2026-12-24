import { TOTAL_GAME_SECONDS } from './constants.js';
import { LEVELS } from './levels.js';
import { WorldState } from './entities.js';
import { Renderer } from './renderer.js';
import { CutscenePlayer } from './cutscenes.js';
import { sound } from './audio.js';

const canvas = document.getElementById('game-canvas');
const renderer = new Renderer(canvas);
const cutscenes = new CutscenePlayer();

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

// Populate level selector dynamically from LEVELS
levelSelect.innerHTML = '';
LEVELS.forEach((lvl, idx) => {
  const opt = document.createElement('option');
  opt.value = String(idx);
  opt.textContent = lvl.shortName || lvl.name;
  levelSelect.appendChild(opt);
});

// Game state
let mode = 'title'; // title, cutscene, playing, dead, levelclear, victory, timeout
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
  sheathe: false,
};

const pressedQueue = {
  up: false,
  down: false,
  careful: false,
  attack: false,
  parry: false,
  sheathe: false,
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
    case 'Space':
    case 'KeyK':
      return 'parry';
    case 'KeyQ':
    case 'KeyE':
    case 'KeyX':
      return 'sheathe';
    default:
      return null;
  }
}

window.addEventListener('keydown', (e) => {
  if (helpDialog.open) {
    if (e.code === 'Escape') helpDialog.close();
    return;
  }

  if (mode === 'cutscene') {
    if (['Space', 'Enter', 'Escape'].includes(e.code)) {
      e.preventDefault();
      cutscenes.skip();
    }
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
    if (mode === 'title') beginWithIntro(Number(levelSelect.value) || 0);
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

// Click/tap canvas skips active cutscene
canvas.addEventListener('pointerdown', () => {
  if (mode === 'cutscene') {
    sound.init();
    cutscenes.skip();
  }
});

// Touch buttons
document.querySelectorAll('.touch-btn').forEach((btn) => {
  const action = btn.dataset.action;
  const press = (e) => {
    e.preventDefault();
    sound.init();
    if (mode === 'cutscene') {
      cutscenes.skip();
      return;
    }
    // On mobile, tapping PAS while sword is drawn sheathes the sword (lets you merge with Shadow!)
    const mapped = (action === 'careful' && world.prince.swordDrawn) ? 'sheathe' : action;
    if (!held[mapped] && mapped in pressedQueue) pressedQueue[mapped] = true;
    held[mapped] = true;
    btn.classList.add('active');
  };
  const release = (e) => {
    e.preventDefault();
    held[action] = false;
    if (action === 'careful') held.sheathe = false;
    btn.classList.remove('active');
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('pointerleave', release);
});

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
  beginWithIntro(Number(levelSelect.value) || 0);
});

btnRestart.addEventListener('click', () => {
  sound.init();
  if (mode === 'title') {
    beginWithIntro(Number(levelSelect.value) || 0);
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
  cutscenes.active = false;
  overlayState.hidden = true;
  overlayTitle.hidden = false;
}

function beginWithIntro(levelIdx) {
  overlayTitle.hidden = true;
  overlayState.hidden = true;
  if (levelIdx === 0) {
    remainingSeconds = TOTAL_GAME_SECONDS;
    playCutscene('intro', () => startGame(0, true));
  } else {
    startGame(levelIdx, false);
  }
}

function playCutscene(key, onDone) {
  mode = 'cutscene';
  overlayTitle.hidden = true;
  overlayState.hidden = true;
  for (const k of Object.keys(held)) held[k] = false;
  cutscenes.play(key, onDone);
  canvas.focus();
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
  if (mode === 'cutscene') {
    cutscenes.update(dt);
    return;
  }
  if (mode !== 'playing') return;

  remainingSeconds -= dt;
  if (remainingSeconds <= 0) {
    remainingSeconds = 0;
    mode = 'timeout';
    sound.death();
    showStateOverlay({
      icon: '⏳',
      title: "S'HA ACABAT EL TEMPS",
      desc: "El rellotge de sorra s'ha buidat i el Gran Visir ha pres el tron.",
      stats: [`Nivell assolit: ${currentLevelIndex + 1} / ${LEVELS.length}`],
      primaryLabel: 'Tornar a intentar-ho',
      onPrimary: () => beginWithIntro(0),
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
    sheathe: held.sheathe,
    upPressed: pressedQueue.up,
    downPressed: pressedQueue.down,
    carefulPressed: pressedQueue.careful,
    attackPressed: pressedQueue.attack,
    parryPressed: pressedQueue.parry,
    sheathePressed: pressedQueue.sheathe,
  };
  pressedQueue.up = false;
  pressedQueue.down = false;
  pressedQueue.careful = false;
  pressedQueue.attack = false;
  pressedQueue.parry = false;
  pressedQueue.sheathe = false;

  world.update(dt, frameInput);

  if (!world.prince.alive) {
    deathDelay += dt;
    if (deathDelay >= 1.25) {
      mode = 'dead';
      showStateOverlay({
        icon: '☠',
        title: 'HAS CAIGUT',
        desc: world.prince.deathReason || 'Les masmorres no perdonen cap error.',
        stats: [
          `Nivell ${currentLevelIndex + 1} / ${LEVELS.length}`,
          `Temps restant: ${formatTime(remainingSeconds)}`,
        ],
        primaryLabel: '↺ Reintentar nivell (Enter)',
        onPrimary: () => restartCurrentLevel(),
      });
    }
    return;
  }

  if (world.levelCleared) {
    const isFinal = currentLevelIndex >= LEVELS.length - 1;
    const savedHp = world.prince.hp;
    const savedMaxHp = world.prince.maxHp;

    if (isFinal) {
      const elapsed = TOTAL_GAME_SECONDS - remainingSeconds;
      playCutscene('victory', () => {
        mode = 'victory';
        showStateOverlay({
          icon: '✦ ♛ ✦',
          title: 'VICTÒRIA REIAL!',
          desc: 'Has derrotat el Gran Visir Jaffar, superat les 6 fases del palau i salvat la Princesa!',
          stats: [
            `Temps emprat: ${formatTime(elapsed)}`,
            `Vida màxima: ${savedMaxHp} ♥`,
            `6 / 6 nivells completats`,
          ],
          primaryLabel: '▶ Jugar de nou',
          onPrimary: () => beginWithIntro(0),
        });
      });
    } else {
      const nextIdx = currentLevelIndex + 1;
      const interludeKey = `interlude_${nextIdx}`;
      playCutscene(interludeKey, () => {
        startGame(nextIdx, false, savedHp, savedMaxHp);
      });
    }
  }
}

function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const rawDt = Math.min(0.05, (timestamp - lastTime) / 1000);
  lastTime = timestamp;

  const step = 1 / 60;
  let acc = rawDt;
  while (acc > 0.0001) {
    const dt = Math.min(step, acc);
    stepGame(dt);
    acc -= dt;
  }

  if (mode === 'cutscene') {
    cutscenes.render(renderer.ctx, remainingSeconds);
  } else {
    renderer.render(world, remainingSeconds, rawDt);
  }
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
