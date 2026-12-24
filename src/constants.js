// Logical canvas dimensions (classic 10x3 dungeon grid + 48px status strip)
export const COLS = 10;
export const ROWS = 3;
export const TILE_W = 64;
export const TILE_H = 112;
export const VIEW_W = COLS * TILE_W; // 640
export const VIEW_H = ROWS * TILE_H; // 336
export const HUD_H = 48;
export const CANVAS_W = VIEW_W; // 640
export const CANVAS_H = VIEW_H + HUD_H; // 384

export const FLOOR_THICKNESS = 14;

/** Y coordinate of the walkable floor top surface for tile row r (0, 1, 2) */
export function floorY(row) {
  return (row + 1) * TILE_H - FLOOR_THICKNESS;
}

// Physics constants (tuned for classic cinematic Prince of Persia feel)
export const GRAVITY = 1150;
export const MAX_FALL_SPEED = 560;
export const RUN_SPEED = 166;
export const WALK_SPEED = 58;
export const DUEL_SPEED = 84;

export const STAND_JUMP_VY = -356;
export const HOP_VX = 138;
export const HOP_VY = -336;
export const RUN_JUMP_VX = 226;
export const RUN_JUMP_VY = -362;

// Fall damage thresholds (in pixels)
export const FALL_HURT_DIST = 158;  // ~2 stories -> -1 HP
export const FALL_FATAL_DIST = 262; // 3+ stories -> fatal

// Prince hitbox
export const PRINCE_W = 20;
export const PRINCE_H = 66;

// Combat height zones (High / Mid / Low)
export const ZONE = {
  HIGH: 'high',
  MID: 'mid',
  LOW: 'low',
};

export const ZONES = [ZONE.HIGH, ZONE.MID, ZONE.LOW];

// Tile codes
export const TILE = {
  AIR: ' ',
  WALL: '#',
  FLOOR: '=',
  LOOSE: 'L',
  SPIKES: 'S',
  GATE: 'G',
  PLATE_OPEN: 'P',
  PLATE_CLOSE: 'D',
  CHOMPER: 'C',
  EXIT: 'E',
  START: 'B',
  MIRROR: 'M',
};

export function hasFloor(ch) {
  return ch !== TILE.AIR && ch !== TILE.WALL;
}

export function isWall(ch) {
  return ch === TILE.WALL;
}

export const TOTAL_GAME_SECONDS = 60 * 60; // Classic 60-minute hourglass
