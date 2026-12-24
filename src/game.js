import { TOTAL_GAME_SECONDS, COLS, ROWS, TILE_W, floorY, hasFloor, TILE } from './constants.js';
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
const btnFullscreen = document.getElementById('btn-fullscreen');
const btnHelp = document.getElementById('btn-help');
const btnCloseHelp = document.getElementById('btn-close-help');
const helpDialog = document.getElementById('help-dialog');
const levelSelect = document.getElementById('level-select');
const gripLevelSelect = document.getElementById('grip-level-select');
const carefulBtns = document.querySelectorAll('.action-careful');
const carefulLabels = document.querySelectorAll('.careful-label');
const muteMiniBtns = document.querySelectorAll('[data-trigger="mute"]');
const cheatInput = document.getElementById('cheat-input');
const btnCheatApply = document.getElementById('btn-cheat-apply');
const cheatPanel = document.getElementById('cheat-panel');

// Progression & classic 1989 MEGAHIT cheat state
const STORAGE_UNLOCK_KEY = 'pop1989_unlocked_level';
let unlockedLevel = 0;
try {
  const saved = Number(localStorage.getItem(STORAGE_UNLOCK_KEY));
  if (Number.isInteger(saved) && saved >= 0 && saved < LEVELS.length) {
    unlockedLevel = saved;
  }
} catch {}

let cheatsEnabled = false;
let secretKeyBuffer = '';

function saveUnlockedLevel(idx) {
  if (idx > unlockedLevel) {
    unlockedLevel = Math.min(LEVELS.length - 1, idx);
    try { localStorage.setItem(STORAGE_UNLOCK_KEY, String(unlockedLevel)); } catch {}
    refreshLevelSelects();
  }
}

// Populate both desktop and handheld level selectors (locking unbeaten levels unless MEGAHIT is active!)
function populateLevelSelect(sel, compact = false) {
  if (!sel) return;
  const prevVal = sel.value;
  sel.innerHTML = '';
  LEVELS.forEach((lvl, idx) => {
    const opt = document.createElement('option');
    const isUnlocked = cheatsEnabled || idx <= unlockedLevel;
    opt.value = String(idx);
    opt.disabled = !isUnlocked;
    const baseLabel = compact
      ? `N${idx + 1}: ${lvl.shortName.replace(/^Nivell \d+:\s*/, '')}`
      : (lvl.shortName || lvl.name);
    opt.textContent = isUnlocked ? baseLabel : `🔒 ${baseLabel}`;
    sel.appendChild(opt);
  });
  if (prevVal !== '' && Number(prevVal) < LEVELS.length) {
    sel.value = prevVal;
  }
}

function refreshLevelSelects() {
  populateLevelSelect(levelSelect, false);
  populateLevelSelect(gripLevelSelect, true);
  syncLevelSelects(currentLevelIndex);
}

let currentLevelIndex = 0;
let levelStartMaxHp = 3;
let levelStartHp = 3;
refreshLevelSelects();

function syncLevelSelects(idx) {
  if (levelSelect) levelSelect.value = String(idx);
  if (gripLevelSelect) gripLevelSelect.value = String(idx);
}

// Game state
let mode = 'title'; // title, cutscene, playing, dead, levelclear, victory, timeout
let world = new WorldState(LEVELS[0]);
let remainingSeconds = TOTAL_GAME_SECONDS;
let deathDelay = 0;
let lastTime = 0;
let lastSwordDrawnUI = false;

// Input state (keyboard + multi-touch pointers)
const keyHeld = {
  left: false,
  right: false,
  up: false,
  down: false,
  careful: false,
  attack: false,
  parry: false,
  sheathe: false,
};

// Map pointerId -> { action, el } for rock-solid multi-touch!
const activePointers = new Map();

const pressedQueue = {
  up: false,
  down: false,
  careful: false,
  attack: false,
  parry: false,
  sheathe: false,
};

function isActionHeld(action) {
  if (keyHeld[action]) return true;
  for (const entry of activePointers.values()) {
    if (entry.action === action) return true;
  }
  return false;
}

function clearAllInputs() {
  for (const k of Object.keys(keyHeld)) keyHeld[k] = false;
  for (const entry of activePointers.values()) {
    entry.el.classList.remove('active');
  }
  activePointers.clear();
}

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

function activateMegahit() {
  if (!cheatsEnabled) {
    cheatsEnabled = true;
    sound.init();
    sound.swordPickup();
    refreshLevelSelects();
    if (cheatPanel) cheatPanel.hidden = false;
    if (cheatInput) cheatInput.value = 'megahit';
  }
  world.showMessage('✦ MODE TRUCS (MEGAHIT) ACTIVAT! Tots els nivells desbloquejats!', 4.6);
}

function runCheat(kind) {
  if (!cheatsEnabled) return;
  sound.init();
  const p = world.prince;

  if (kind === 'feather') {
    if (mode !== 'playing' || !p.alive) return;
    p.featherTimer = 30;
    sound.potion(true);
    world.spawnParticles(world.curRx, world.curRy, p.x, p.y - 36, 18, {
      color: '#6ce2ff',
      speedMin: 25,
      speedMax: 110,
      vyBias: -90,
      life: 0.7,
    });
    world.showMessage('✦ TRUC (Shift+W): Caiguda de Ploma activada 30s!', 3.2);
  } else if (kind === 'resurrect') {
    if (mode !== 'dead' && p.alive) return;
    mode = 'playing';
    overlayState.hidden = true;
    deathDelay = 0;
    p.alive = true;
    p.hp = p.maxHp;
    p.state = 'idle';
    p.vx = 0;
    p.vy = 0;
    p.invulnTimer = 2.2;
    p.featherTimer = Math.max(p.featherTimer, 4);
    // Ensure Prince is placed on a safe floor tile (not stuck over spikes or abyss)
    const curCol = Math.max(0, Math.min(COLS - 1, Math.floor(p.x / TILE_W)));
    const curRow = Math.max(0, Math.min(ROWS - 1, Math.floor((p.y - 8) / 112)));
    const curTile = world.getTile(world.curRx, world.curRy, curCol, curRow);
    if (!hasFloor(curTile) || curTile === TILE.SPIKES || curTile === TILE.CHOMPER || p.y > 336) {
      // Find nearest safe floor tile in current room
      let placed = false;
      for (let r = curRow; r >= 0 && !placed; r--) {
        for (let d = 0; d < COLS && !placed; d++) {
          for (const c of [curCol - d, curCol + d]) {
            if (c < 0 || c >= COLS) continue;
            const ch = world.getTile(world.curRx, world.curRy, c, r);
            if (hasFloor(ch) && ch !== TILE.SPIKES && ch !== TILE.CHOMPER) {
              p.x = c * TILE_W + TILE_W * 0.5;
              p.y = floorY(r);
              placed = true;
              break;
            }
          }
        }
      }
    }
    p.grounded = true;
    p.fallStartY = p.y;
    sound.shadowMerge();
    world.spawnParticles(world.curRx, world.curRy, p.x, p.y - 34, 24, {
      color: '#ffe680',
      speedMin: 35,
      speedMax: 150,
      vyBias: -80,
      life: 0.7,
    });
    world.showMessage('✦ TRUC (Shift+R): Has ressuscitat!', 3.2);
    canvas.focus();
  } else if (kind === 'maxhp') {
    if (mode !== 'playing' || !p.alive) return;
    p.maxHp = Math.min(8, p.maxHp + 1);
    p.hp = p.maxHp;
    sound.potion(true);
    world.showMessage('✦ TRUC (Shift+T): +1 Vida Màxima i salut completa!', 3.0);
  } else if (kind === 'killguard') {
    if (mode !== 'playing') return;
    let killed = false;
    for (const g of world.guards) {
      if (g.alive && g.rx === world.curRx && g.ry === world.curRy) {
        g.alive = false;
        g.merged = g.rank === 'shadow';
        g.state = 'dead';
        killed = true;
      }
    }
    if (killed) {
      sound.hit(true);
      world.showMessage('✦ TRUC (Shift+K): Guàrdia derrotat!', 2.6);
    }
  } else if (kind === 'skip') {
    if (currentLevelIndex < LEVELS.length - 1) {
      const nextIdx = currentLevelIndex + 1;
      saveUnlockedLevel(nextIdx);
      levelStartMaxHp = p.maxHp;
      levelStartHp = p.hp;
      startGame(nextIdx, false, p.hp, p.maxHp);
      world.showMessage(`✦ TRUC (Shift+L): Salt al ${LEVELS[nextIdx].shortName}`, 3.2);
    }
  } else if (kind === 'time') {
    remainingSeconds = Math.min(TOTAL_GAME_SECONDS, remainingSeconds + 300);
    sound.potion(false);
    world.showMessage('✦ TRUC (+): +5 minuts al rellotge!', 2.6);
  }
}

window.addEventListener('keydown', (e) => {
  if (helpDialog.open) {
    if (e.code === 'Escape') helpDialog.close();
    return;
  }

  // Classic 1989 secret typing detector ("megahit")
  if (e.key && e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
    secretKeyBuffer = (secretKeyBuffer + e.key.toLowerCase()).slice(-10);
    if (secretKeyBuffer.endsWith('megahit')) {
      secretKeyBuffer = '';
      activateMegahit();
      return;
    }
  }

  // Classic 1989 MEGAHIT hotkeys (Shift + W/R/L/T/K/+)
  if (cheatsEnabled && e.shiftKey) {
    if (e.code === 'KeyW') { e.preventDefault(); runCheat('feather'); return; }
    if (e.code === 'KeyR') { e.preventDefault(); runCheat('resurrect'); return; }
    if (e.code === 'KeyL') { e.preventDefault(); runCheat('skip'); return; }
    if (e.code === 'KeyT') { e.preventDefault(); runCheat('maxhp'); return; }
    if (e.code === 'KeyK') { e.preventDefault(); runCheat('killguard'); return; }
    if (e.code === 'Equal' || e.key === '+') { e.preventDefault(); runCheat('time'); return; }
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
    if (mode === 'title') beginWithIntro(Number(levelSelect?.value) || 0);
    else btnStatePrimary.click();
    return;
  }

  const action = mapKeyToAction(e.code);
  if (!action) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  if (!keyHeld[action] && action in pressedQueue) {
    pressedQueue[action] = true;
  }
  keyHeld[action] = true;
});

window.addEventListener('keyup', (e) => {
  const action = mapKeyToAction(e.code);
  if (action) keyHeld[action] = false;
});

window.addEventListener('blur', clearAllInputs);

// Click/tap canvas skips active cutscene
canvas.addEventListener('pointerdown', () => {
  if (mode === 'cutscene') {
    sound.init();
    cutscenes.skip();
  }
});

// Multi-touch handheld controls (supports simultaneous D-pad + Attack/Parry!)
document.querySelectorAll('.touch-btn').forEach((btn) => {
  const rawAction = btn.dataset.action;

  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    sound.init();
    if (mode === 'cutscene') {
      cutscenes.skip();
      return;
    }
    try { btn.setPointerCapture(e.pointerId); } catch {}
    const mapped = (rawAction === 'careful' && world.prince.swordDrawn) ? 'sheathe' : rawAction;
    if (!isActionHeld(mapped) && mapped in pressedQueue) {
      pressedQueue[mapped] = true;
    }
    activePointers.set(e.pointerId, { action: mapped, el: btn });
    btn.classList.add('active');
  });

  const releasePointer = (e) => {
    e.preventDefault();
    const entry = activePointers.get(e.pointerId);
    if (entry) {
      entry.el.classList.remove('active');
      activePointers.delete(e.pointerId);
    } else {
      btn.classList.remove('active');
    }
  };

  btn.addEventListener('pointerup', releasePointer);
  btn.addEventListener('pointercancel', releasePointer);
  btn.addEventListener('lostpointercapture', releasePointer);
});

// Fullscreen toggle helper
function toggleFullscreen() {
  const root = document.documentElement;
  if (!document.fullscreenElement) {
    if (root.requestFullscreen) root.requestFullscreen().catch(() => {});
    else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
  } else {
    if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
  }
}

function toggleMute() {
  const muted = sound.toggleMute();
  if (btnMute) {
    btnMute.setAttribute('aria-pressed', String(muted));
    btnMute.textContent = btnMute.textContent.length > 2 ? (muted ? '🔇 Silenci' : '🔊 So') : (muted ? '🔇' : '🔊');
  }
  muteMiniBtns.forEach((b) => {
    b.textContent = muted ? '🔇' : '🔊';
  });
}

function openHelp() {
  if (!helpDialog.open) helpDialog.showModal();
}

// Wire toolbar & grip mini-buttons
if (btnMute) btnMute.addEventListener('click', toggleMute);
if (btnHelp) btnHelp.addEventListener('click', openHelp);
if (btnFullscreen) btnFullscreen.addEventListener('click', toggleFullscreen);
btnTitleHelp.addEventListener('click', openHelp);
btnCloseHelp.addEventListener('click', () => helpDialog.close());
helpDialog.addEventListener('click', (e) => {
  if (e.target === helpDialog) helpDialog.close();
});

// Secret cheat input & buttons inside Controls modal (great for mobile/iPad too!)
function handleCheatInputSubmit() {
  if (!cheatInput) return;
  const val = cheatInput.value.trim().toLowerCase();
  if (val === 'megahit' || val === 'prince megahit') {
    activateMegahit();
  } else {
    cheatInput.value = '';
    cheatInput.placeholder = 'Codi desconegut... (megahit)';
  }
}
if (btnCheatApply) btnCheatApply.addEventListener('click', handleCheatInputSubmit);
if (cheatInput) {
  cheatInput.addEventListener('keydown', (e) => {
    if (e.code === 'Enter') {
      e.preventDefault();
      handleCheatInputSubmit();
    }
  });
}
document.querySelectorAll('[data-cheat]').forEach((btn) => {
  btn.addEventListener('click', () => {
    helpDialog.close();
    runCheat(btn.dataset.cheat);
  });
});

document.querySelectorAll('[data-trigger]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.init();
    const trg = btn.dataset.trigger;
    if (trg === 'restart') {
      if (mode === 'title') beginWithIntro(currentLevelIndex);
      else restartCurrentLevel();
    } else if (trg === 'mute') {
      toggleMute();
    } else if (trg === 'help') {
      openHelp();
    } else if (trg === 'fullscreen') {
      toggleFullscreen();
    }
  });
});

btnStart.addEventListener('click', () => {
  sound.init();
  beginWithIntro(Number(levelSelect?.value) || 0);
});

if (btnRestart) {
  btnRestart.addEventListener('click', () => {
    sound.init();
    if (mode === 'title') {
      beginWithIntro(Number(levelSelect?.value) || 0);
    } else {
      restartCurrentLevel();
    }
  });
}

function onLevelChange(sel) {
  if (!sel) return;
  sel.addEventListener('change', () => {
    sound.init();
    const idx = Number(sel.value);
    if (!cheatsEnabled && idx > unlockedLevel) {
      syncLevelSelects(currentLevelIndex);
      world.showMessage('Has de superar els nivells anteriors per desbloquejar-lo!', 3.2);
      return;
    }
    startGame(idx, false, levelStartHp, levelStartMaxHp);
    sel.blur();
  });
}
onLevelChange(levelSelect);
onLevelChange(gripLevelSelect);

btnStateSecondary.addEventListener('click', () => {
  showTitle();
});

function showTitle() {
  mode = 'title';
  cutscenes.active = false;
  clearAllInputs();
  overlayState.hidden = true;
  overlayTitle.hidden = false;
}

function beginWithIntro(levelIdx) {
  overlayTitle.hidden = true;
  overlayState.hidden = true;
  if (levelIdx === 0) {
    levelStartMaxHp = 3;
    levelStartHp = 3;
    remainingSeconds = TOTAL_GAME_SECONDS;
    playCutscene('intro', () => startGame(0, true, 3, 3));
  } else {
    startGame(levelIdx, false, levelStartHp, levelStartMaxHp);
  }
}

function playCutscene(key, onDone) {
  mode = 'cutscene';
  overlayTitle.hidden = true;
  overlayState.hidden = true;
  clearAllInputs();
  cutscenes.play(key, onDone);
  canvas.focus();
}

function startGame(levelIdx, resetTimer = false, carryHp = null, carryMaxHp = null) {
  currentLevelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIdx));
  syncLevelSelects(currentLevelIndex);
  if (resetTimer) remainingSeconds = TOTAL_GAME_SECONDS;
  const maxHpToUse = carryMaxHp !== null ? carryMaxHp : levelStartMaxHp;
  const hpToUse = carryHp !== null ? Math.min(maxHpToUse, carryHp) : maxHpToUse;
  levelStartMaxHp = maxHpToUse;
  levelStartHp = hpToUse;
  world = new WorldState(LEVELS[currentLevelIndex], hpToUse, maxHpToUse);
  deathDelay = 0;
  mode = 'playing';
  overlayTitle.hidden = true;
  overlayState.hidden = true;
  canvas.focus();
}

function restartCurrentLevel() {
  // Restore exact Max HP from the start of the level (no Elixir farming!) and NEVER reset the hourglass!
  startGame(currentLevelIndex, false, levelStartMaxHp, levelStartMaxHp);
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

function syncDynamicTouchLabels() {
  const drawn = mode === 'playing' && world.prince.swordDrawn;
  if (drawn === lastSwordDrawnUI) return;
  lastSwordDrawnUI = drawn;
  carefulBtns.forEach((b) => b.classList.toggle('sheathe-mode', drawn));
  carefulLabels.forEach((lbl) => {
    lbl.textContent = drawn ? 'ENFUNDAR (Q)' : 'PAS LENT';
  });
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
    left: isActionHeld('left'),
    right: isActionHeld('right'),
    up: isActionHeld('up'),
    down: isActionHeld('down'),
    careful: isActionHeld('careful'),
    attack: isActionHeld('attack'),
    parry: isActionHeld('parry'),
    sheathe: isActionHeld('sheathe'),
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
  syncDynamicTouchLabels();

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
        primaryLabel: cheatsEnabled ? '✨ Ressuscitar aquí (Shift+R)' : '↺ Reintentar nivell',
        onPrimary: () => (cheatsEnabled ? runCheat('resurrect') : restartCurrentLevel()),
      });
    }
    return;
  }

  if (world.levelCleared) {
    const isFinal = currentLevelIndex >= LEVELS.length - 1;
    const savedHp = world.prince.hp;
    const savedMaxHp = world.prince.maxHp;

    if (isFinal) {
      saveUnlockedLevel(LEVELS.length - 1);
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
      saveUnlockedLevel(nextIdx);
      levelStartMaxHp = savedMaxHp;
      levelStartHp = savedHp;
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
