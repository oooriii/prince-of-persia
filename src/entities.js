import {
  COLS,
  ROWS,
  TILE_W,
  TILE_H,
  VIEW_W,
  VIEW_H,
  GRAVITY,
  MAX_FALL_SPEED,
  RUN_SPEED,
  WALK_SPEED,
  DUEL_SPEED,
  STAND_JUMP_VY,
  HOP_VX,
  HOP_VY,
  RUN_JUMP_VX,
  RUN_JUMP_VY,
  FALL_HURT_DIST,
  FALL_FATAL_DIST,
  PRINCE_W,
  PRINCE_H,
  TILE,
  floorY,
  hasFloor,
  isWall,
} from './constants.js';
import { sound } from './audio.js';

export function keyOf(rx, ry, col, row) {
  return `${rx},${ry},${col},${row}`;
}

export class WorldState {
  constructor(levelDef, carryHp = null, carryMaxHp = null) {
    this.def = levelDef;
    this.gridW = levelDef.gridW;
    this.gridH = levelDef.gridH;

    // Mutable tile grids per room
    this.rooms = levelDef.rooms.map((rowArr) =>
      rowArr.map((roomDef) => ({
        name: roomDef.name,
        hint: roomDef.hint || '',
        tiles: roomDef.rows.map((str) => str.split('')),
        torches: roomDef.torches ? roomDef.torches.map((t) => ({ ...t })) : [],
      }))
    );

    // Gates & Exit doors state map
    this.gates = new Map();
    // Plates state map
    this.plates = new Map();
    // Spikes state map
    this.spikes = new Map();
    // Chompers state map
    this.chompers = new Map();
    // Loose floor tiles state map
    this.loose = new Map();
    // Falling debris tiles
    this.fallingTiles = [];
    // Items across all rooms
    this.items = [];
    // Guards across all rooms
    this.guards = [];
    // Visual particles (sparks, dust, potion glow, blood/hit flashes)
    this.particles = [];
    // Links map from plate key -> array of { targetKey, duration, permanent }
    this.links = new Map();

    // Populate room objects
    for (let ry = 0; ry < this.gridH; ry++) {
      for (let rx = 0; rx < this.gridW; rx++) {
        const roomDef = levelDef.rooms[ry][rx];
        const tiles = this.rooms[ry][rx].tiles;

        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const ch = tiles[r][c];
            const k = keyOf(rx, ry, c, r);
            if (ch === TILE.GATE || ch === TILE.EXIT) {
              this.gates.set(k, {
                rx, ry, col: c, row: r,
                isExit: ch === TILE.EXIT,
                open: 0, // 0 = closed, 1 = fully open
                targetOpen: 0,
                timer: 0,
                permanent: false,
                wasOpen: false,
              });
            } else if (ch === TILE.PLATE_OPEN || ch === TILE.PLATE_CLOSE) {
              this.plates.set(k, {
                rx, ry, col: c, row: r,
                type: ch,
                pressed: false,
                pressDepth: 0,
                heldByDebris: false,
              });
            } else if (ch === TILE.SPIKES) {
              this.spikes.set(k, {
                rx, ry, col: c, row: r,
                ext: 0, // 0 = hidden, 1 = extended
                timer: 0,
              });
            } else if (ch === TILE.CHOMPER) {
              this.chompers.set(k, {
                rx, ry, col: c, row: r,
                phase: ((rx * 3 + c * 1.3 + r) % 2.2),
                period: 2.35,
                closed: 0,
                snapped: false,
              });
            } else if (ch === TILE.LOOSE) {
              this.loose.set(k, {
                rx, ry, col: c, row: r,
                shaking: false,
                shakeTimer: 0,
                fallen: false,
              });
            }
          }
        }

        if (roomDef.links) {
          for (const lk of roomDef.links) {
            const fk = keyOf(lk.from.rx, lk.from.ry, lk.from.col, lk.from.row);
            const tk = keyOf(lk.to.rx, lk.to.ry, lk.to.col, lk.to.row);
            if (!this.links.has(fk)) this.links.set(fk, []);
            this.links.get(fk).push({
              targetKey: tk,
              duration: lk.duration || 10,
              permanent: Boolean(lk.permanent),
            });
          }
        }

        if (roomDef.items) {
          for (const it of roomDef.items) {
            this.items.push({
              ...it,
              rx,
              ry,
              x: it.col * TILE_W + TILE_W * 0.5,
              y: floorY(it.row),
              collected: false,
              bobPhase: Math.random() * Math.PI * 2,
            });
          }
        }

        if (roomDef.guards) {
          for (const g of roomDef.guards) {
            this.guards.push(new Guard(rx, ry, g));
          }
        }
      }
    }

    // Current camera room
    this.curRx = levelDef.startRoom.rx;
    this.curRy = levelDef.startRoom.ry;

    // Prince entity
    const maxHp = carryMaxHp !== null ? carryMaxHp : 3;
    const hp = carryHp !== null ? Math.min(maxHp, Math.max(3, carryHp)) : maxHp;
    this.prince = new Prince(
      levelDef.startTile.col * TILE_W + TILE_W * 0.5,
      floorY(levelDef.startTile.row),
      levelDef.startDir,
      levelDef.startsWithSword,
      hp,
      maxHp
    );

    this.message = levelDef.rooms[this.curRy][this.curRx].hint || levelDef.name;
    this.messageTimer = 4.2;
    this.levelCleared = false;
    this.screenShake = 0;
    this.roomFlash = 0.25;
  }

  showMessage(text, duration = 3.2) {
    this.message = text;
    this.messageTimer = duration;
  }

  getRoom(rx, ry) {
    if (ry < 0 || ry >= this.gridH || rx < 0 || rx >= this.gridW) return null;
    return this.rooms[ry][rx];
  }

  getTile(rx, ry, col, row) {
    let nrx = rx;
    let nry = ry;
    let nc = col;
    let nr = row;
    while (nc < 0) { nc += COLS; nrx--; }
    while (nc >= COLS) { nc -= COLS; nrx++; }
    while (nr < 0) { nr += ROWS; nry--; }
    while (nr >= ROWS) { nr -= ROWS; nry++; }
    const room = this.getRoom(nrx, nry);
    if (!room) return TILE.WALL;
    return room.tiles[nr][nc];
  }

  isBlockingGate(rx, ry, col, row) {
    const k = keyOf(rx, ry, col, row);
    const gate = this.gates.get(k);
    if (!gate || gate.isExit) return false;
    return gate.open < 0.72;
  }

  spawnParticles(rx, ry, x, y, count, opts = {}) {
    for (let i = 0; i < count; i++) {
      const ang = opts.angle !== undefined
        ? opts.angle + (Math.random() - 0.5) * (opts.spread ?? 1.4)
        : Math.random() * Math.PI * 2;
      const spd = (opts.speedMin ?? 25) + Math.random() * ((opts.speedMax ?? 120) - (opts.speedMin ?? 25));
      this.particles.push({
        rx,
        ry,
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + (opts.vyBias ?? -40),
        life: (opts.life ?? 0.45) * (0.65 + Math.random() * 0.5),
        maxLife: opts.life ?? 0.45,
        size: (opts.size ?? 3) * (0.7 + Math.random() * 0.6),
        color: opts.color || '#ffd27d',
        gravity: opts.gravity ?? 360,
      });
    }
  }

  triggerPlate(plate) {
    if (!plate.pressed) {
      plate.pressed = true;
      sound.plate();
    }
    const pk = keyOf(plate.rx, plate.ry, plate.col, plate.row);
    const links = this.links.get(pk) || [];
    for (const lk of links) {
      const gate = this.gates.get(lk.targetKey);
      if (!gate) continue;
      if (plate.type === TILE.PLATE_OPEN) {
        if (gate.open < 0.15 && gate.targetOpen === 0) {
          sound.gateMove();
        }
        gate.targetOpen = 1;
        gate.permanent = gate.permanent || lk.permanent;
        gate.timer = Math.max(gate.timer, lk.duration);
        if (gate.isExit && !gate.wasOpen) {
          gate.wasOpen = true;
          this.showMessage('La porta de sortida s\'està obrint!', 2.6);
        }
      } else if (plate.type === TILE.PLATE_CLOSE) {
        gate.targetOpen = 0;
        gate.timer = 0;
      }
    }
  }

  update(dt, input) {
    if (this.messageTimer > 0) this.messageTimer = Math.max(0, this.messageTimer - dt);
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 18);
    if (this.roomFlash > 0) this.roomFlash = Math.max(0, this.roomFlash - dt * 2.2);

    this._updateMechanisms(dt);
    this._updateFallingTiles(dt);
    this._updateParticles(dt);

    // Update Prince
    this.prince.update(dt, input, this);

    // Update Guards in current room
    for (const g of this.guards) {
      if (g.rx === this.curRx && g.ry === this.curRy) {
        g.update(dt, this);
      }
    }

    // Update item animations
    for (const it of this.items) {
      if (!it.collected) it.bobPhase += dt * 3.2;
    }
  }

  _updateMechanisms(dt) {
    // Gates & Exit Doors
    for (const gate of this.gates.values()) {
      const speed = gate.isExit ? 0.55 : (gate.targetOpen > gate.open ? 1.55 : 0.42);
      if (gate.targetOpen > gate.open) {
        gate.open = Math.min(1, gate.open + speed * dt);
      } else if (gate.targetOpen < gate.open) {
        const prev = gate.open;
        gate.open = Math.max(0, gate.open - speed * dt);
        if (prev > 0.05 && gate.open === 0 && gate.rx === this.curRx && gate.ry === this.curRy) {
          sound.gateSlam();
          this.screenShake = 3;
        }
      }

      if (gate.targetOpen === 1 && !gate.permanent) {
        gate.timer -= dt;
        if (gate.timer <= 0) {
          gate.targetOpen = 0;
        }
      }
    }

    // Plates reset visual depth when nothing stands on them
    for (const plate of this.plates.values()) {
      if (plate.heldByDebris) {
        this.triggerPlate(plate);
        plate.pressDepth = 1;
        continue;
      }
      let occupied = false;
      if (plate.rx === this.curRx && plate.ry === this.curRy) {
        const p = this.prince;
        if (p.alive && p.grounded) {
          const pc = Math.floor(p.x / TILE_W);
          const pr = Math.floor((p.y - 4) / TILE_H);
          if (pc === plate.col && pr === plate.row) occupied = true;
        }
        for (const g of this.guards) {
          if (g.alive && g.rx === plate.rx && g.ry === plate.ry) {
            const gc = Math.floor(g.x / TILE_W);
            const gr = Math.floor((g.y - 4) / TILE_H);
            if (gc === plate.col && gr === plate.row) occupied = true;
          }
        }
      }
      if (occupied) {
        this.triggerPlate(plate);
        plate.pressDepth = Math.min(1, plate.pressDepth + dt * 10);
      } else {
        plate.pressed = false;
        plate.pressDepth = Math.max(0, plate.pressDepth - dt * 5);
      }
    }

    // Spikes
    for (const sp of this.spikes.values()) {
      if (sp.timer > 0) {
        sp.timer -= dt;
        sp.ext = Math.min(1, sp.ext + dt * 14);
      } else {
        sp.ext = Math.max(0, sp.ext - dt * 3.2);
      }
    }

    // Chompers
    for (const ch of this.chompers.values()) {
      ch.phase = (ch.phase + dt) % ch.period;
      // Open most of the time, fast snap shut around t = 1.55..1.85
      const t = ch.phase;
      if (t >= 1.48 && t < 1.62) {
        ch.closed = (t - 1.48) / 0.14;
        if (!ch.snapped && ch.closed > 0.7) {
          ch.snapped = true;
          if (ch.rx === this.curRx && ch.ry === this.curRy) {
            sound.chomper();
            this.spawnParticles(ch.rx, ch.ry, ch.col * TILE_W + TILE_W * 0.5, floorY(ch.row) - 34, 6, {
              color: '#ffe4a3',
              speedMin: 40,
              speedMax: 120,
              life: 0.25,
            });
          }
        }
      } else if (t >= 1.62 && t < 1.92) {
        ch.closed = 1;
      } else if (t >= 1.92 && t < 2.28) {
        ch.closed = 1 - (t - 1.92) / 0.36;
        ch.snapped = false;
      } else {
        ch.closed = 0;
        ch.snapped = false;
      }
    }

    // Loose tiles
    for (const lt of this.loose.values()) {
      if (lt.shaking && !lt.fallen) {
        lt.shakeTimer += dt;
        if (Math.random() < 0.35 && lt.rx === this.curRx && lt.ry === this.curRy) {
          this.spawnParticles(lt.rx, lt.ry, lt.col * TILE_W + Math.random() * TILE_W, floorY(lt.row) + 12, 1, {
            color: '#a88762',
            speedMin: 5,
            speedMax: 25,
            vyBias: 20,
            life: 0.45,
            size: 2.5,
          });
        }
        if (lt.shakeTimer >= 0.44) {
          lt.fallen = true;
          const room = this.getRoom(lt.rx, lt.ry);
          if (room) room.tiles[lt.row][lt.col] = TILE.AIR;
          this.fallingTiles.push({
            rx: lt.rx,
            ry: lt.ry,
            col: lt.col,
            x: lt.col * TILE_W,
            y: floorY(lt.row),
            vy: 30,
          });
        }
      }
    }
  }

  _updateFallingTiles(dt) {
    for (let i = this.fallingTiles.length - 1; i >= 0; i--) {
      const ft = this.fallingTiles[i];
      ft.vy = Math.min(MAX_FALL_SPEED, ft.vy + GRAVITY * dt);
      const prevY = ft.y;
      ft.y += ft.vy * dt;

      if (ft.y > VIEW_H) {
        if (ft.ry + 1 < this.gridH) {
          ft.ry += 1;
          ft.y -= VIEW_H;
        } else {
          this.fallingTiles.splice(i, 1);
          continue;
        }
      }

      // Check landing on any solid floor below
      for (let r = 0; r < ROWS; r++) {
        const fy = floorY(r);
        if (prevY <= fy - 4 && ft.y >= fy) {
          const tile = this.getTile(ft.rx, ft.ry, ft.col, r);
          if (hasFloor(tile) || isWall(tile)) {
            if (ft.rx === this.curRx && ft.ry === this.curRy) {
              sound.looseCrash();
              this.screenShake = 5;
              this.spawnParticles(ft.rx, ft.ry, ft.x + TILE_W * 0.5, fy, 14, {
                color: '#b8946a',
                speedMin: 35,
                speedMax: 150,
                vyBias: -90,
                life: 0.55,
              });
            }
            // Hold down pressure plate if it landed on one!
            const pk = keyOf(ft.rx, ft.ry, ft.col, r);
            const plate = this.plates.get(pk);
            if (plate) {
              plate.heldByDebris = true;
              this.triggerPlate(plate);
            }
            // Damage guard below
            for (const g of this.guards) {
              if (g.alive && g.rx === ft.rx && g.ry === ft.ry) {
                const gc = Math.floor(g.x / TILE_W);
                const gr = Math.floor((g.y - 4) / TILE_H);
                if (gc === ft.col && gr === r) {
                  g.takeDamage(2, 0, this);
                }
              }
            }
            // Damage Prince if crushed
            if (this.prince.alive && ft.rx === this.curRx && ft.ry === this.curRy) {
              const pc = Math.floor(this.prince.x / TILE_W);
              const pr = Math.floor((this.prince.y - 4) / TILE_H);
              if (pc === ft.col && pr === r && Math.abs(this.prince.y - fy) < 24) {
                this.prince.takeDamage(1, 0, this, 'T\'ha caigut una llosa al damunt!');
              }
            }
            this.fallingTiles.splice(i, 1);
            break;
          }
        }
      }
    }
  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }
}

export class Prince {
  constructor(x, y, dir = 1, hasSword = false, hp = 3, maxHp = 3) {
    this.x = x;
    this.y = y; // feet Y
    this.vx = 0;
    this.vy = 0;
    this.dir = dir; // 1 right, -1 left
    this.grounded = true;
    this.fallStartY = y;

    this.hasSword = hasSword;
    this.swordDrawn = false;
    this.hp = hp;
    this.maxHp = maxHp;
    this.alive = true;
    this.deathReason = '';

    this.state = 'idle'; // idle, run, walk, jump, fall, hang, climb, crouch, drink, duel, attack, parry, hurt, dead, exit
    this.stateTimer = 0;
    this.animTime = 0;
    this.stepAccum = 0;

    // Ledge climbing data
    this.hangTarget = null; // { rx, ry, col, row, x, y, climbDir }
    this.climbStartX = 0;
    this.climbStartY = 0;

    // Combat timers
    this.attackCooldown = 0;
    this.attackHitDone = false;
    this.parryWindow = 0;
    this.invulnTimer = 0;

    // Feather fall buff
    this.featherTimer = 0;
  }

  getActiveGuard(world) {
    let best = null;
    let bestDist = 260;
    for (const g of world.guards) {
      if (!g.alive || g.rx !== world.curRx || g.ry !== world.curRy) continue;
      if (Math.abs(g.y - this.y) > 48) continue;
      const d = Math.abs(g.x - this.x);
      if (d < bestDist) {
        bestDist = d;
        best = g;
      }
    }
    return best;
  }

  takeDamage(amount, knockDir, world, reason = 'Has caigut en combat.') {
    if (!this.alive || this.invulnTimer > 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.72;
    sound.hit();
    world.screenShake = 6;
    world.spawnParticles(world.curRx, world.curRy, this.x, this.y - 36, 12, {
      color: '#ff493d',
      speedMin: 40,
      speedMax: 145,
      vyBias: -50,
      life: 0.42,
    });

    if (this.hp <= 0) {
      this.die(world, reason);
    } else {
      this.state = 'hurt';
      this.stateTimer = 0.28;
      this.vx = knockDir * 115;
    }
  }

  die(world, reason = 'El destí t\'ha vençut.') {
    if (!this.alive) return;
    this.alive = false;
    this.hp = 0;
    this.state = 'dead';
    this.stateTimer = 0;
    this.vx = 0;
    this.deathReason = reason;
    sound.death();
    world.screenShake = 8;
    world.showMessage(reason, 5);
  }

  update(dt, input, world) {
    this.animTime += dt;
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.featherTimer > 0) this.featherTimer = Math.max(0, this.featherTimer - dt);

    if (!this.alive) {
      this.stateTimer += dt;
      if (!this.grounded) {
        this.vy = Math.min(MAX_FALL_SPEED, this.vy + GRAVITY * dt);
        this._moveVertical(dt, world);
      }
      return;
    }

    if (this.state === 'exit') {
      this.stateTimer += dt;
      if (this.stateTimer >= 0.85) {
        world.levelCleared = true;
      }
      return;
    }

    // Climbing up animation
    if (this.state === 'climb') {
      this.stateTimer += dt;
      const dur = 0.34;
      const t = Math.min(1, this.stateTimer / dur);
      const ease = t * t * (3 - 2 * t);
      this.x = this.climbStartX + (this.hangTarget.standX - this.climbStartX) * ease;
      this.y = this.climbStartY + (this.hangTarget.standY - this.climbStartY) * ease;
      if (t >= 1) {
        // Handle vertical room transition if ledge was in upper room!
        if (this.hangTarget.ry !== world.curRy) {
          world.curRy = this.hangTarget.ry;
          world.roomFlash = 0.22;
          this.y = this.hangTarget.upperLocalY;
          const rm = world.getRoom(world.curRx, world.curRy);
          if (rm && rm.hint) world.showMessage(rm.hint, 3.0);
        }
        this.grounded = true;
        this.fallStartY = this.y;
        this.vx = 0;
        this.vy = 0;
        this.hangTarget = null;
        this.state = 'idle';
      }
      return;
    }

    // Hanging from a ledge
    if (this.state === 'hang') {
      this.stateTimer += dt;
      this.vx = 0;
      this.vy = 0;
      if (input.upPressed || (input.up && this.stateTimer > 0.14)) {
        this.state = 'climb';
        this.stateTimer = 0;
        this.climbStartX = this.x;
        this.climbStartY = this.y;
        sound.grab();
      } else if (input.downPressed || (input.down && this.stateTimer > 0.16)) {
        // Safe drop from ledge!
        this.state = 'fall';
        this.grounded = false;
        this.fallStartY = this.y; // Hanging already lowers you by ~64px, so 1-floor drop is tiny!
        this.hangTarget = null;
        this.vy = 20;
      }
      return;
    }

    // Drinking / pickup animation
    if (this.state === 'drink') {
      this.stateTimer -= dt;
      this.vx = 0;
      if (this.stateTimer <= 0) {
        this.state = 'idle';
      }
      return;
    }

    // Hurt stagger
    if (this.state === 'hurt') {
      this.stateTimer -= dt;
      this._moveHorizontal(dt, world);
      this.vx *= Math.pow(0.05, dt);
      if (!this.grounded) {
        this.vy = Math.min(MAX_FALL_SPEED, this.vy + GRAVITY * dt);
        this._moveVertical(dt, world);
      }
      if (this.stateTimer <= 0) {
        this.state = this.swordDrawn ? 'duel' : 'idle';
      }
      return;
    }

    // Auto-engage sword duel when near an active guard
    const guard = this.getActiveGuard(world);
    if (guard && this.hasSword && this.grounded && !this.swordDrawn && this.state !== 'crouch') {
      this.swordDrawn = true;
      this.dir = guard.x >= this.x ? 1 : -1;
      sound.swordDraw();
    } else if (!guard && this.swordDrawn && this.grounded && this.state === 'duel') {
      // Sheathe automatically if guard is gone/dead
      if (input.downPressed || Math.abs(this.vx) < 1) {
        // Keep drawn briefly or sheathe after guard dies
        this.swordDrawn = false;
        this.state = 'idle';
      }
    }

    // Manual draw/sheathe
    if (input.attackPressed && this.hasSword && this.grounded && !this.swordDrawn) {
      this.swordDrawn = true;
      sound.swordDraw();
    }

    // Sword Attack & Parry states
    if (this.state === 'attack') {
      this.stateTimer -= dt;
      this.vx *= Math.pow(0.04, dt);
      this._moveHorizontal(dt, world);
      if (!this.attackHitDone && this.stateTimer < 0.22 && this.stateTimer > 0.08) {
        this._checkSwordHit(world);
      }
      if (this.stateTimer <= 0) {
        this.state = this.swordDrawn ? 'duel' : 'idle';
      }
      return;
    }

    if (this.state === 'parry') {
      this.stateTimer -= dt;
      this.parryWindow = Math.max(0, this.stateTimer);
      this.vx *= Math.pow(0.05, dt);
      this._moveHorizontal(dt, world);
      if (this.stateTimer <= 0) {
        this.state = 'duel';
      }
      return;
    }

    // DUEL STANCE CONTROLS
    if (this.swordDrawn && this.grounded) {
      if (guard) {
        this.dir = guard.x >= this.x ? 1 : -1;
      }
      if (input.downPressed) {
        // Sheathe to flee
        this.swordDrawn = false;
        this.state = 'idle';
      } else if ((input.attackPressed || input.carefulPressed) && this.attackCooldown <= 0) {
        this.state = 'attack';
        this.stateTimer = 0.32;
        this.attackCooldown = 0.36;
        this.attackHitDone = false;
        this.vx = this.dir * 85;
        sound.swordSwing();
        return;
      } else if (input.upPressed || input.parryPressed) {
        this.state = 'parry';
        this.stateTimer = 0.34;
        this.parryWindow = 0.34;
        this.vx = -this.dir * 35;
        return;
      } else {
        this.state = 'duel';
        let move = 0;
        if (input.left) move -= 1;
        if (input.right) move += 1;
        this.vx = move * DUEL_SPEED;
        if (move !== 0) {
          this.stepAccum += Math.abs(this.vx) * dt;
          if (this.stepAccum > 28) {
            this.stepAccum = 0;
            sound.step(true);
          }
        }
      }
    } else if (this.grounded) {
      // NORMAL EXPLORATION CONTROLS
      // Check exit door entry
      if (input.upPressed && this._tryEnterExitDoor(world)) {
        return;
      }

      // Check item pickup / potion drink with Down
      if (input.downPressed && this._tryInteractItem(world)) {
        return;
      }

      // Check safe ledge climb-down with Down near an open edge!
      if (input.downPressed && this._tryClimbDownLedge(world)) {
        return;
      }

      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);

      if (input.down && moveDir === 0) {
        this.state = 'crouch';
        this.vx = 0;
      } else if (input.upPressed) {
        // Jump! Standing vertical jump, forward hop, or running leap!
        if (Math.abs(this.vx) > 115 && moveDir === this.dir) {
          this.vx = this.dir * RUN_JUMP_VX;
          this.vy = RUN_JUMP_VY;
        } else if (moveDir !== 0) {
          this.dir = moveDir;
          this.vx = moveDir * HOP_VX;
          this.vy = HOP_VY;
        } else {
          this.vx = 0;
          this.vy = STAND_JUMP_VY;
        }
        this.grounded = false;
        this.fallStartY = this.y;
        this.state = 'jump';
        sound.jump();
      } else if (moveDir !== 0) {
        this.dir = moveDir;
        const speed = input.careful ? WALK_SPEED : RUN_SPEED;
        // Careful step stops safely at a cliff edge!
        if (input.careful && this._isEdgeAhead(world, moveDir)) {
          this.vx = 0;
          this.state = 'idle';
        } else {
          this.vx = moveDir * speed;
          this.state = input.careful ? 'walk' : 'run';
          this.stepAccum += Math.abs(this.vx) * dt;
          if (this.stepAccum > (input.careful ? 22 : 34)) {
            this.stepAccum = 0;
            sound.step(input.careful);
          }
        }
      } else {
        this.vx *= Math.pow(0.001, dt);
        if (Math.abs(this.vx) < 8) this.vx = 0;
        this.state = 'idle';
      }
    } else {
      // AIRBORNE
      // Slight air control for responsive modern feel
      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (moveDir !== 0 && Math.abs(this.vx) < 95) {
        this.vx += moveDir * 140 * dt;
      }

      // Check Ledge Grab when holding Up or Shift (or pressing Up while rising/near apex)
      if ((input.up || input.careful) && this.vy > -180 && this.vy < 260) {
        if (this._tryGrabLedge(world)) {
          return;
        }
      }

      const grav = this.featherTimer > 0 && this.vy > 0 ? GRAVITY * 0.24 : GRAVITY;
      const maxFall = this.featherTimer > 0 ? 150 : MAX_FALL_SPEED;
      this.vy = Math.min(maxFall, this.vy + grav * dt);
      this.state = this.vy < 0 ? 'jump' : 'fall';
    }

    // Apply movement & collisions
    this._moveHorizontal(dt, world);
    this._moveVertical(dt, world);

    // Room horizontal transitions
    if (this.x < 6) {
      if (world.curRx > 0) {
        world.curRx -= 1;
        this.x = VIEW_W - 10;
        this.swordDrawn = false;
        world.roomFlash = 0.2;
        const rm = world.getRoom(world.curRx, world.curRy);
        if (rm && rm.hint) world.showMessage(rm.hint, 3.2);
      } else {
        this.x = 6;
        this.vx = 0;
      }
    } else if (this.x > VIEW_W - 6) {
      if (world.curRx < world.gridW - 1) {
        world.curRx += 1;
        this.x = 10;
        this.swordDrawn = false;
        world.roomFlash = 0.2;
        const rm = world.getRoom(world.curRx, world.curRy);
        if (rm && rm.hint) world.showMessage(rm.hint, 3.2);
      } else {
        this.x = VIEW_W - 6;
        this.vx = 0;
      }
    }

    // Room vertical fall transition
    if (this.y > VIEW_H + 16) {
      if (world.curRy < world.gridH - 1) {
        world.curRy += 1;
        this.y -= VIEW_H;
        this.fallStartY -= VIEW_H;
        this.swordDrawn = false;
        world.roomFlash = 0.2;
        const rm = world.getRoom(world.curRx, world.curRy);
        if (rm && rm.hint) world.showMessage(rm.hint, 3.2);
      } else {
        this.die(world, 'Has caigut a l\'abisme de les masmorres!');
      }
    }

    // Check floor hazards (loose tiles, spikes, chompers)
    this._checkHazards(world, input);
  }

  _moveHorizontal(dt, world) {
    if (this.vx === 0) return;
    const nextX = this.x + this.vx * dt;
    const halfW = PRINCE_W * 0.5;
    const row = Math.max(0, Math.min(ROWS - 1, Math.floor((this.y - 10) / TILE_H)));
    const headRow = Math.max(0, Math.min(ROWS - 1, Math.floor((this.y - PRINCE_H + 8) / TILE_H)));

    const edgeX = this.vx > 0 ? nextX + halfW : nextX - halfW;
    const col = Math.floor(edgeX / TILE_W);

    if (col >= 0 && col < COLS) {
      const checkRows = row === headRow ? [row] : [row, headRow];
      for (const r of checkRows) {
        const ch = world.getTile(world.curRx, world.curRy, col, r);
        if (isWall(ch)) {
          this.x = this.vx > 0 ? col * TILE_W - halfW - 0.5 : (col + 1) * TILE_W + halfW + 0.5;
          this.vx = 0;
          return;
        }
        // Closed iron gate sits on the right-center side of its tile
        if (ch === TILE.GATE && world.isBlockingGate(world.curRx, world.curRy, col, r)) {
          const gateX = col * TILE_W + TILE_W * 0.5;
          const prevEdge = this.vx > 0 ? this.x + halfW : this.x - halfW;
          if ((this.vx > 0 && prevEdge <= gateX + 4 && edgeX >= gateX - 5) ||
              (this.vx < 0 && prevEdge >= gateX - 4 && edgeX <= gateX + 5)) {
            this.x = this.vx > 0 ? gateX - halfW - 5 : gateX + halfW + 5;
            this.vx = 0;
            return;
          }
        }
      }
    }

    this.x = nextX;
  }

  _moveVertical(dt, world) {
    const prevY = this.y;
    const col = Math.max(0, Math.min(COLS - 1, Math.floor(this.x / TILE_W)));

    if (this.grounded) {
      // Check if floor still exists under feet (check left and right edge of narrow feet)
      const r = Math.max(0, Math.min(ROWS - 1, Math.floor((this.y - 4) / TILE_H)));
      const leftCol = Math.max(0, Math.min(COLS - 1, Math.floor((this.x - 7) / TILE_W)));
      const rightCol = Math.max(0, Math.min(COLS - 1, Math.floor((this.x + 7) / TILE_W)));
      const tL = world.getTile(world.curRx, world.curRy, leftCol, r);
      const tR = world.getTile(world.curRx, world.curRy, rightCol, r);
      if (!hasFloor(tL) && !hasFloor(tR)) {
        this.grounded = false;
        this.fallStartY = this.y;
        this.swordDrawn = false;
      }
      return;
    }

    this.y += this.vy * dt;

    // Ceiling bump
    if (this.vy < 0) {
      const headY = this.y - PRINCE_H;
      const headRow = Math.floor(headY / TILE_H);
      if (headRow >= 0 && headRow < ROWS) {
        const ch = world.getTile(world.curRx, world.curRy, col, headRow);
        const ceilBottom = floorY(headRow) + 14;
        if ((hasFloor(ch) || isWall(ch)) && headY < ceilBottom && prevY - PRINCE_H >= ceilBottom - 16) {
          this.y = ceilBottom + PRINCE_H;
          this.vy = 20;
        }
      }
    }

    // Floor landing
    if (this.vy >= 0) {
      for (let r = 0; r < ROWS; r++) {
        const fy = floorY(r);
        if (prevY <= fy + 6 && this.y >= fy) {
          const leftCol = Math.max(0, Math.min(COLS - 1, Math.floor((this.x - 7) / TILE_W)));
          const rightCol = Math.max(0, Math.min(COLS - 1, Math.floor((this.x + 7) / TILE_W)));
          const tC = world.getTile(world.curRx, world.curRy, col, r);
          const tL = world.getTile(world.curRx, world.curRy, leftCol, r);
          const tR = world.getTile(world.curRx, world.curRy, rightCol, r);

          if (hasFloor(tC) || hasFloor(tL) || hasFloor(tR)) {
            this.y = fy;
            this.vy = 0;
            this.grounded = true;
            const fallDist = this.y - this.fallStartY;

            // Spikes kill immediately on hard landing!
            if (tC === TILE.SPIKES && fallDist > 26 && this.featherTimer <= 0) {
              const sp = world.spikes.get(keyOf(world.curRx, world.curRy, col, r));
              if (sp) { sp.timer = 1.6; sp.ext = 1; }
              sound.spikes();
              this.die(world, 'Has caigut sobre les punxes!');
              return;
            }

            if (this.featherTimer <= 0 && fallDist >= FALL_FATAL_DIST) {
              sound.land(true);
              this.die(world, 'La caiguda ha estat massa alta!');
            } else if (this.featherTimer <= 0 && fallDist >= FALL_HURT_DIST) {
              sound.land(true);
              this.takeDamage(1, 0, world, 'Has mort per la caiguda!');
            } else {
              sound.land(fallDist > 85);
            }
            this.fallStartY = this.y;
            return;
          }
        }
      }
    }
  }

  _isEdgeAhead(world, dir) {
    const r = Math.max(0, Math.min(ROWS - 1, Math.floor((this.y - 4) / TILE_H)));
    const probeX = this.x + dir * 14;
    const col = Math.floor(probeX / TILE_W);
    if (col < 0 || col >= COLS) return false;
    const ch = world.getTile(world.curRx, world.curRy, col, r);
    return ch === TILE.AIR;
  }

  _tryGrabLedge(world) {
    // Prince hands reach ~86px above feet
    const handY = this.y - PRINCE_H - 18;
    const dirsToCheck = [this.dir, -this.dir];

    // Check floors in current room (r = 0,1,2) AND row 2 of the room directly above!
    const candidates = [
      { ry: world.curRy, row: 0, fy: floorY(0) },
      { ry: world.curRy, row: 1, fy: floorY(1) },
      { ry: world.curRy, row: 2, fy: floorY(2) },
    ];
    if (world.curRy > 0) {
      candidates.unshift({ ry: world.curRy - 1, row: 2, fy: floorY(2) - VIEW_H });
    }

    for (const cand of candidates) {
      // Hands must be near the target floor surface
      if (Math.abs(handY - cand.fy) > 26) continue;

      const curCol = Math.max(0, Math.min(COLS - 1, Math.floor(this.x / TILE_W)));
      // Current column at target floor must be open air so Prince isn't clipping through a ceiling
      const aboveMe = world.getTile(world.curRx, cand.ry, curCol, cand.row);
      if (aboveMe !== TILE.AIR) continue;

      for (const d of dirsToCheck) {
        const ledgeCol = curCol + d;
        if (ledgeCol < 0 || ledgeCol >= COLS) continue;
        const ledgeTile = world.getTile(world.curRx, cand.ry, ledgeCol, cand.row);
        if (!hasFloor(ledgeTile)) continue;
        // Don't climb into a closed gate
        if (ledgeTile === TILE.GATE && world.isBlockingGate(world.curRx, cand.ry, ledgeCol, cand.row)) continue;

        const edgeX = d === 1 ? ledgeCol * TILE_W : (ledgeCol + 1) * TILE_W;
        if (Math.abs(this.x - edgeX) <= 34) {
          this.dir = d;
          this.state = 'hang';
          this.stateTimer = 0;
          this.vx = 0;
          this.vy = 0;
          this.x = edgeX - d * 10;
          this.y = cand.fy + PRINCE_H + 6;
          this.hangTarget = {
            rx: world.curRx,
            ry: cand.ry,
            standX: edgeX + d * 20,
            standY: cand.fy,
            upperLocalY: floorY(cand.row),
          };
          sound.grab();
          return true;
        }
      }
    }
    return false;
  }

  _tryClimbDownLedge(world) {
    const r = Math.max(0, Math.min(ROWS - 1, Math.floor((this.y - 4) / TILE_H)));
    const col = Math.max(0, Math.min(COLS - 1, Math.floor(this.x / TILE_W)));
    const fy = floorY(r);

    // Check left and right neighboring tiles for an open shaft
    for (const d of [this.dir, -this.dir]) {
      const dropCol = col + d;
      if (dropCol < 0 || dropCol >= COLS) continue;
      if (world.getTile(world.curRx, world.curRy, dropCol, r) !== TILE.AIR) continue;
      const edgeX = d === 1 ? dropCol * TILE_W : (dropCol + 1) * TILE_W;
      if (Math.abs(this.x - edgeX) <= 28) {
        // Turn to face the ledge and hang safely!
        this.dir = -d;
        this.grounded = false;
        this.state = 'hang';
        this.stateTimer = 0;
        this.vx = 0;
        this.vy = 0;
        this.x = edgeX + d * 10;
        this.y = fy + PRINCE_H + 6;
        this.hangTarget = {
          rx: world.curRx,
          ry: world.curRy,
          standX: edgeX - d * 20,
          standY: fy,
          upperLocalY: fy,
        };
        sound.grab();
        return true;
      }
    }
    return false;
  }

  _tryInteractItem(world) {
    for (const it of world.items) {
      if (it.collected || it.rx !== world.curRx || it.ry !== world.curRy) continue;
      if (Math.abs(it.x - this.x) < 34 && Math.abs(it.y - this.y) < 20) {
        it.collected = true;
        this.state = 'drink';
        this.stateTimer = 0.52;
        this.vx = 0;

        if (it.type === 'sword') {
          this.hasSword = true;
          sound.swordPickup();
          world.showMessage('Has recuperat la teva espasa! Prem F per atacar.', 4.0);
          world.spawnParticles(world.curRx, world.curRy, it.x, it.y - 16, 18, {
            color: '#ffe496',
            speedMin: 30,
            speedMax: 140,
            vyBias: -70,
            life: 0.65,
          });
        } else if (it.type === 'red_potion') {
          this.hp = Math.min(this.maxHp, this.hp + 1);
          sound.potion(false);
          world.showMessage('Poció de vida: +1 punt de salut!', 2.6);
          world.spawnParticles(world.curRx, world.curRy, this.x, this.y - 34, 14, {
            color: '#ff5247',
            speedMin: 25,
            speedMax: 95,
            vyBias: -80,
            life: 0.55,
          });
        } else if (it.type === 'big_potion') {
          this.maxHp = Math.min(8, this.maxHp + 1);
          this.hp = this.maxHp;
          sound.potion(true);
          world.showMessage('Elixir Reial: +1 Vida Màxima i salut restaurada!', 3.6);
          world.spawnParticles(world.curRx, world.curRy, this.x, this.y - 36, 22, {
            color: '#ff9642',
            speedMin: 35,
            speedMax: 130,
            vyBias: -90,
            life: 0.7,
          });
        } else if (it.type === 'feather_potion') {
          this.featherTimer = 18;
          sound.potion(true);
          world.showMessage('Poció de Ploma: caiguda suau durant 18 segons!', 3.6);
          world.spawnParticles(world.curRx, world.curRy, this.x, this.y - 36, 18, {
            color: '#6ce2ff',
            speedMin: 25,
            speedMax: 110,
            vyBias: -95,
            life: 0.7,
          });
        }
        return true;
      }
    }
    return false;
  }

  _tryEnterExitDoor(world) {
    const col = Math.max(0, Math.min(COLS - 1, Math.floor(this.x / TILE_W)));
    const row = Math.max(0, Math.min(ROWS - 1, Math.floor((this.y - 4) / TILE_H)));
    if (world.getTile(world.curRx, world.curRy, col, row) !== TILE.EXIT) return false;
    const gate = world.gates.get(keyOf(world.curRx, world.curRy, col, row));
    if (gate && gate.open > 0.75) {
      this.state = 'exit';
      this.stateTimer = 0;
      this.x = col * TILE_W + TILE_W * 0.5;
      this.vx = 0;
      this.swordDrawn = false;
      sound.levelClear();
      world.showMessage('NIVELL COMPLETAT!', 3.0);
      return true;
    }
    world.showMessage('La porta està tancada! Cerca la llosa que l\'obre.', 2.5);
    return false;
  }

  _checkSwordHit(world) {
    for (const g of world.guards) {
      if (!g.alive || g.rx !== world.curRx || g.ry !== world.curRy) continue;
      if (Math.abs(g.y - this.y) > 36) continue;
      const dx = (g.x - this.x) * this.dir;
      if (dx > 10 && dx < 72) {
        this.attackHitDone = true;
        if (g.state === 'parry' || (g.parryChance > 0 && Math.random() < g.parryChance && g.state === 'duel')) {
          // Guard parried!
          g.triggerParry(world, this);
        } else {
          g.takeDamage(1, this.dir, world);
        }
        return;
      }
    }
  }

  _checkHazards(world, input) {
    if (!this.alive) return;
    const col = Math.max(0, Math.min(COLS - 1, Math.floor(this.x / TILE_W)));
    const row = Math.max(0, Math.min(ROWS - 1, Math.floor((this.y - 6) / TILE_H)));
    const k = keyOf(world.curRx, world.curRy, col, row);

    // Loose floor tile
    if (this.grounded) {
      const lt = world.loose.get(k);
      if (lt && !lt.shaking && !lt.fallen) {
        lt.shaking = true;
        sound.looseShake();
      }
    }

    // Spikes
    const sp = world.spikes.get(k);
    if (sp && this.grounded) {
      const tileCenter = col * TILE_W + TILE_W * 0.5;
      if (Math.abs(this.x - tileCenter) < 22) {
        const movingFast = Math.abs(this.vx) > WALK_SPEED + 15 && !input.careful;
        if (movingFast) {
          if (sp.timer <= 0) sound.spikes();
          sp.timer = 1.6;
          sp.ext = 1;
          this.die(world, 'Les punxes t\'han travessat! Fes servir Shift o salta.');
          return;
        }
      }
    }

    // Chompers
    const ch = world.chompers.get(k);
    if (ch && ch.closed > 0.72) {
      const bladeX = col * TILE_W + TILE_W * 0.5;
      const bladeBottom = floorY(row);
      if (Math.abs(this.x - bladeX) < 15 && this.y > bladeBottom - 56 && this.y <= bladeBottom + 8) {
        this.die(world, 'La guillotina t\'ha partit en dos!');
      }
    }
  }
}

export class Guard {
  constructor(rx, ry, def) {
    this.rx = rx;
    this.ry = ry;
    this.x = def.col * TILE_W + TILE_W * 0.5;
    this.y = floorY(def.row);
    this.homeX = this.x;
    this.dir = def.dir ?? -1;
    this.hp = def.hp ?? 3;
    this.maxHp = this.hp;
    this.rank = def.rank || 'guard'; // guard, captain, vizier
    this.name = def.name || 'Guàrdia';
    this.alive = true;

    this.state = 'idle'; // idle, duel, windup, attack, parry, hurt, dead
    this.stateTimer = 0;
    this.thinkTimer = 0.4;
    this.attackCooldown = 0.7;
    this.attackHitDone = false;
    this.animTime = Math.random() * 5;
    this.vx = 0;

    // Difficulty parameters by rank
    this.parryChance = this.rank === 'vizier' ? 0.45 : this.rank === 'captain' ? 0.3 : 0.16;
    this.windupDur = this.rank === 'vizier' ? 0.28 : this.rank === 'captain' ? 0.34 : 0.40;
  }

  triggerParry(world, prince) {
    this.state = 'parry';
    this.stateTimer = 0.28;
    this.vx = -this.dir * 45;
    prince.vx = -prince.dir * 70;
    sound.swordParry();
    const midX = (this.x + prince.x) * 0.5;
    world.spawnParticles(this.rx, this.ry, midX, this.y - 42, 14, {
      color: '#fff0a8',
      speedMin: 60,
      speedMax: 180,
      vyBias: -40,
      life: 0.32,
      size: 2.5,
    });
  }

  takeDamage(amount, knockDir, world) {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - amount);
    sound.hit();
    world.screenShake = 4;
    world.spawnParticles(this.rx, this.ry, this.x, this.y - 38, 12, {
      color: '#ff5c4a',
      speedMin: 40,
      speedMax: 140,
      vyBias: -45,
      life: 0.42,
    });

    if (this.hp <= 0) {
      this.alive = false;
      this.state = 'dead';
      this.stateTimer = 0;
      this.vx = knockDir * 60;
      world.showMessage(`Has derrotat: ${this.name}!`, 2.5);
    } else {
      this.state = 'hurt';
      this.stateTimer = 0.32;
      this.vx = knockDir * 110;
    }
  }

  update(dt, world) {
    this.animTime += dt;
    if (!this.alive) {
      this.stateTimer += dt;
      return;
    }

    if (this.attackCooldown > 0) this.attackCooldown -= dt;

    const prince = world.prince;
    const sameFloor = Math.abs(prince.y - this.y) < 42;
    const dx = prince.x - this.x;
    const dist = Math.abs(dx);

    if (this.state === 'hurt') {
      this.stateTimer -= dt;
      this._stepHorizontal(dt, world);
      this.vx *= Math.pow(0.05, dt);
      if (this.stateTimer <= 0) this.state = 'duel';
      return;
    }

    if (this.state === 'parry') {
      this.stateTimer -= dt;
      this._stepHorizontal(dt, world);
      this.vx *= Math.pow(0.05, dt);
      if (this.stateTimer <= 0) {
        // Quick riposte chance after parrying!
        this.state = 'duel';
        this.attackCooldown = 0.25;
      }
      return;
    }

    if (this.state === 'windup') {
      this.stateTimer -= dt;
      this.vx = 0;
      if (this.stateTimer <= 0) {
        this.state = 'attack';
        this.stateTimer = 0.28;
        this.attackHitDone = false;
        this.vx = this.dir * 80;
        sound.swordSwing();
      }
      return;
    }

    if (this.state === 'attack') {
      this.stateTimer -= dt;
      this._stepHorizontal(dt, world);
      this.vx *= Math.pow(0.05, dt);
      if (!this.attackHitDone && this.stateTimer < 0.2 && this.stateTimer > 0.06) {
        const pdx = (prince.x - this.x) * this.dir;
        if (prince.alive && sameFloor && pdx > 8 && pdx < 68) {
          this.attackHitDone = true;
          if (prince.state === 'parry' && prince.parryWindow > 0 && prince.dir === -this.dir) {
            // Prince parried cleanly!
            sound.swordParry();
            this.state = 'hurt';
            this.stateTimer = 0.36;
            this.vx = -this.dir * 95;
            prince.attackCooldown = 0.05; // Instant riposte window!
            const midX = (this.x + prince.x) * 0.5;
            world.spawnParticles(this.rx, this.ry, midX, this.y - 42, 16, {
              color: '#fff4b8',
              speedMin: 70,
              speedMax: 190,
              vyBias: -45,
              life: 0.36,
              size: 2.6,
            });
          } else {
            prince.takeDamage(1, this.dir, world, `El ${this.name} t'ha derrotat!`);
          }
        }
      }
      if (this.stateTimer <= 0) {
        this.state = 'duel';
        this.attackCooldown = this.rank === 'vizier' ? 0.58 : this.rank === 'captain' ? 0.72 : 0.88;
      }
      return;
    }

    // Engage Prince if on same floor
    if (prince.alive && sameFloor && dist < 300) {
      this.state = 'duel';
      this.dir = dx >= 0 ? 1 : -1;

      if (!prince.hasSword && dist < 130 && world.messageTimer <= 0.1) {
        world.showMessage('No tens espasa! Fuig cap a l\'oest per trobar-ne una!', 2.6);
      }

      if (dist <= 60 && this.attackCooldown <= 0) {
        // Telegraphed windup so player can parry!
        this.state = 'windup';
        this.stateTimer = this.windupDur;
        this.vx = 0;
        return;
      }

      if (dist > 56) {
        this.vx = this.dir * (this.rank === 'vizier' ? 76 : 62);
      } else if (dist < 36) {
        this.vx = -this.dir * 45;
      } else {
        this.vx = 0;
      }
      this._stepHorizontal(dt, world);
    } else {
      this.state = 'idle';
      this.vx = 0;
    }
  }

  _stepHorizontal(dt, world) {
    if (this.vx === 0) return;
    const nextX = this.x + this.vx * dt;
    const row = Math.max(0, Math.min(ROWS - 1, Math.floor((this.y - 6) / TILE_H)));
    const probeX = nextX + (this.vx > 0 ? 14 : -14);
    const col = Math.floor(probeX / TILE_W);

    // Don't walk off room edge, into walls, gates, chompers, spikes, or pits
    if (col < 0 || col >= COLS) {
      this.vx = 0;
      return;
    }
    const ch = world.getTile(this.rx, this.ry, col, row);
    if (!hasFloor(ch) || isWall(ch) || ch === TILE.SPIKES || ch === TILE.CHOMPER) {
      this.vx = 0;
      return;
    }
    if (ch === TILE.GATE && world.isBlockingGate(this.rx, this.ry, col, row)) {
      this.vx = 0;
      return;
    }
    this.x = nextX;
  }
}
