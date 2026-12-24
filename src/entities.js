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
  ZONE,
  ZONES,
  TILE,
  floorY,
  hasFloor,
  isWall,
} from './constants.js';
import { sound } from './audio.js';

export function keyOf(rx, ry, col, row) {
  return `${rx},${ry},${col},${row}`;
}

function randomOtherZone(current) {
  const opts = ZONES.filter((z) => z !== current);
  return opts[Math.floor(Math.random() * opts.length)];
}

export class WorldState {
  constructor(levelDef, carryHp = null, carryMaxHp = null) {
    this.def = levelDef;
    this.gridW = levelDef.gridW;
    this.gridH = levelDef.gridH;

    this.rooms = levelDef.rooms.map((rowArr) =>
      rowArr.map((roomDef) => ({
        name: roomDef.name,
        hint: roomDef.hint || '',
        tiles: roomDef.rows.map((str) => str.split('')),
        torches: roomDef.torches ? roomDef.torches.map((t) => ({ ...t })) : [],
      }))
    );

    this.gates = new Map();
    this.plates = new Map();
    this.spikes = new Map();
    this.chompers = new Map();
    this.loose = new Map();
    this.mirrors = new Map();
    this.shadowActors = [];
    this.fallingTiles = [];
    this.items = [];
    this.guards = [];
    this.particles = [];
    this.floatingTexts = [];
    this.links = new Map();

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
                open: 0,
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
                ext: 0,
                timer: 0,
              });
            } else if (ch === TILE.CHOMPER) {
              this.chompers.set(k, {
                rx, ry, col: c, row: r,
                phase: ((rx * 3 + c * 1.15 + r * 0.7) % 2.1),
                period: roomDef.chomperPeriod || 2.3,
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
            } else if (ch === TILE.MIRROR) {
              this.mirrors.set(k, {
                rx, ry, col: c, row: r,
                broken: false,
                flash: 0,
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

        if (roomDef.shadowThief) {
          const st = roomDef.shadowThief;
          this.shadowActors.push({
            kind: 'thief',
            rx,
            ry,
            x: st.col * TILE_W + TILE_W * 0.5,
            y: floorY(st.row),
            targetX: st.targetCol * TILE_W + TILE_W * 0.5,
            targetRow: st.row,
            dir: st.targetCol >= st.col ? 1 : -1,
            phase: 'waiting', // waiting, run_to_potion, drink, flee, done
            timer: 0,
            animTime: 0,
            active: true,
          });
        }
      }
    }

    this.curRx = levelDef.startRoom.rx;
    this.curRy = levelDef.startRoom.ry;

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

  spawnFloatingText(rx, ry, x, y, text, color = '#ffe38f') {
    this.floatingTexts.push({
      rx,
      ry,
      x,
      y,
      text,
      color,
      life: 0.95,
      maxLife: 0.95,
    });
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
          this.showMessage("La porta de sortida s'està obrint!", 2.6);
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
    this._updateShadowActors(dt);
    this._updateParticles(dt);

    this.prince.update(dt, input, this);

    for (const g of this.guards) {
      if (g.rx === this.curRx && g.ry === this.curRy) {
        g.update(dt, this);
      }
    }

    for (const it of this.items) {
      if (!it.collected) it.bobPhase += dt * 3.2;
    }
  }

  _updateMechanisms(dt) {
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

    for (const sp of this.spikes.values()) {
      if (sp.timer > 0) {
        sp.timer -= dt;
        sp.ext = Math.min(1, sp.ext + dt * 14);
      } else {
        sp.ext = Math.max(0, sp.ext - dt * 3.2);
      }
    }

    for (const ch of this.chompers.values()) {
      ch.phase = (ch.phase + dt) % ch.period;
      const t = ch.phase;
      const snapStart = ch.period * 0.64;
      const snapClose = ch.period * 0.70;
      const snapHold = ch.period * 0.83;
      const snapOpen = ch.period * 0.97;
      if (t >= snapStart && t < snapClose) {
        ch.closed = (t - snapStart) / (snapClose - snapStart);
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
      } else if (t >= snapClose && t < snapHold) {
        ch.closed = 1;
      } else if (t >= snapHold && t < snapOpen) {
        ch.closed = 1 - (t - snapHold) / (snapOpen - snapHold);
        ch.snapped = false;
      } else {
        ch.closed = 0;
        ch.snapped = false;
      }
    }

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
        if (lt.shakeTimer >= 0.42) {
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
            const pk = keyOf(ft.rx, ft.ry, ft.col, r);
            const plate = this.plates.get(pk);
            if (plate) {
              plate.heldByDebris = true;
              this.triggerPlate(plate);
            }
            for (const g of this.guards) {
              if (g.alive && g.rx === ft.rx && g.ry === ft.ry) {
                const gc = Math.floor(g.x / TILE_W);
                const gr = Math.floor((g.y - 4) / TILE_H);
                if (gc === ft.col && gr === r) {
                  g.takeDamage(2, 0, this, true);
                }
              }
            }
            if (this.prince.alive && ft.rx === this.curRx && ft.ry === this.curRy) {
              const pc = Math.floor(this.prince.x / TILE_W);
              const pr = Math.floor((this.prince.y - 4) / TILE_H);
              if (pc === ft.col && pr === r && Math.abs(this.prince.y - fy) < 24) {
                this.prince.takeDamage(1, 0, this, "T'ha caigut una llosa al damunt!");
              }
            }
            this.fallingTiles.splice(i, 1);
            break;
          }
        }
      }
    }
  }

  _updateShadowActors(dt) {
    for (let i = this.shadowActors.length - 1; i >= 0; i--) {
      const sa = this.shadowActors[i];
      if (!sa.active) {
        this.shadowActors.splice(i, 1);
        continue;
      }
      sa.animTime += dt;

      if (sa.kind === 'escape') {
        sa.timer += dt;
        if (sa.timer < 0.65) {
          // Dramatic pause facing the Prince after bursting out of the mirror
          sa.dir = this.prince.x < sa.x ? -1 : 1;
        } else {
          // Sprint east into the next rooms!
          sa.dir = 1;
          sa.x += 205 * dt;
          if (Math.random() < 0.45) {
            this.spawnParticles(sa.rx, sa.ry, sa.x, sa.y - 30, 1, {
              color: '#a36bff',
              speedMin: 10,
              speedMax: 45,
              vyBias: -15,
              life: 0.35,
              size: 3,
              gravity: 40,
            });
          }
          if (sa.x > VIEW_W + 24) {
            sa.active = false;
          }
        }
      } else if (sa.kind === 'thief') {
        if (sa.rx !== this.curRx || sa.ry !== this.curRy) continue;
        if (sa.phase === 'waiting') {
          sa.timer += dt;
          if (sa.timer >= 0.35) {
            sa.phase = 'run_to_potion';
            sound.shadowTaunt();
          }
        } else if (sa.phase === 'run_to_potion') {
          const dx = sa.targetX - sa.x;
          sa.dir = dx >= 0 ? 1 : -1;
          if (Math.abs(dx) < 10) {
            sa.x = sa.targetX;
            sa.phase = 'drink';
            sa.timer = 0;
            // Steal the potion at target location!
            for (const it of this.items) {
              if (!it.collected && it.rx === sa.rx && it.ry === sa.ry && Math.abs(it.x - sa.targetX) < 28 && Math.abs(it.y - sa.y) < 20) {
                it.collected = true;
                sound.potion(false);
                this.spawnParticles(sa.rx, sa.ry, it.x, it.y - 18, 16, {
                  color: '#c27dff',
                  speedMin: 30,
                  speedMax: 120,
                  vyBias: -75,
                  life: 0.55,
                });
                this.spawnFloatingText(sa.rx, sa.ry, sa.x, sa.y - 72, 'HAHA! MEVA!', '#d59cff');
                this.showMessage("El teu Doble t'ha robat la poció! Però n'hi ha una altra a l'esquerra...", 4.2);
                break;
              }
            }
          } else {
            sa.x += sa.dir * 185 * dt;
          }
        } else if (sa.phase === 'drink') {
          sa.timer += dt;
          if (sa.timer >= 0.65) {
            sa.phase = 'flee';
            sa.timer = 0;
            this.spawnParticles(sa.rx, sa.ry, sa.x, sa.y - 34, 24, {
              color: '#9b5cff',
              speedMin: 40,
              speedMax: 150,
              vyBias: -60,
              life: 0.5,
            });
            sa.active = false;
          }
        }
      }
    }

    // Update mirror flash fade
    for (const m of this.mirrors.values()) {
      if (m.flash > 0) m.flash = Math.max(0, m.flash - dt * 2.5);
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

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 24 * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }
}

export class Prince {
  constructor(x, y, dir = 1, hasSword = false, hp = 3, maxHp = 3) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.dir = dir;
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

    this.hangTarget = null;
    this.climbStartX = 0;
    this.climbStartY = 0;

    // 3-zone tactical combat state
    this.zone = ZONE.MID;
    this.attackZone = ZONE.MID;
    this.parryZone = ZONE.MID;
    this.attackCooldown = 0;
    this.attackHitDone = false;
    this.parryWindow = 0;
    this.riposteReady = 0;
    this.invulnTimer = 0;
    this.sheatheCooldown = 0;

    this.featherTimer = 0;
  }

  getActiveGuard(world) {
    let best = null;
    let bestDist = 270;
    for (const g of world.guards) {
      if (!g.alive || g.rx !== world.curRx || g.ry !== world.curRy) continue;
      if (Math.abs(g.y - this.y) > 48) continue;
      if (g._hasHazardBetween(world, g.x, this.x)) continue;
      const d = Math.abs(g.x - this.x);
      if (d < bestDist) {
        bestDist = d;
        best = g;
      }
    }
    return best;
  }

  takeDamage(amount, knockDir, world, reason = 'Has caigut en combat.', heavy = false) {
    if (!this.alive || this.invulnTimer > 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.65;
    sound.hit(heavy);
    world.screenShake = heavy ? 9 : 6;
    world.spawnParticles(world.curRx, world.curRy, this.x, this.y - 36, heavy ? 18 : 12, {
      color: '#ff493d',
      speedMin: 40,
      speedMax: 155,
      vyBias: -50,
      life: 0.45,
    });
    if (amount >= 2) {
      world.spawnFloatingText(world.curRx, world.curRy, this.x, this.y - 74, `-${amount} COP PESAT!`, '#ff6154');
    }

    if (this.hp <= 0) {
      this.die(world, reason);
    } else {
      this.state = 'hurt';
      this.stateTimer = heavy ? 0.38 : 0.26;
      this.vx = knockDir * (heavy ? 160 : 115);
    }
  }

  die(world, reason = "El destí t'ha vençut.") {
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
    if (this.riposteReady > 0) this.riposteReady = Math.max(0, this.riposteReady - dt);
    if (this.sheatheCooldown > 0) this.sheatheCooldown = Math.max(0, this.sheatheCooldown - dt);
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

    if (this.state === 'climb') {
      this.stateTimer += dt;
      const dur = 0.34;
      const t = Math.min(1, this.stateTimer / dur);
      const ease = t * t * (3 - 2 * t);
      this.x = this.climbStartX + (this.hangTarget.standX - this.climbStartX) * ease;
      this.y = this.climbStartY + (this.hangTarget.standY - this.climbStartY) * ease;
      if (t >= 1) {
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
        this.state = 'fall';
        this.grounded = false;
        this.fallStartY = this.y;
        this.hangTarget = null;
        this.vy = 20;
      }
      return;
    }

    if (this.state === 'drink') {
      this.stateTimer -= dt;
      this.vx = 0;
      if (this.stateTimer <= 0) this.state = 'idle';
      return;
    }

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

    // Auto-engage sword duel when approaching a live guard (unless Shadow is peaceful for merge!)
    const guard = this.getActiveGuard(world);
    if (guard && guard.state !== 'peaceful' && this.hasSword && this.grounded && !this.swordDrawn && this.sheatheCooldown <= 0 && this.state !== 'crouch') {
      this.swordDrawn = true;
      this.zone = ZONE.MID;
      this.dir = guard.x >= this.x ? 1 : -1;
      sound.swordDraw();
    } else if ((!guard || guard.state === 'peaceful') && this.swordDrawn && this.grounded && this.state === 'duel') {
      this.swordDrawn = false;
      this.state = 'idle';
    }

    // Manual draw sword
    if (input.attackPressed && this.hasSword && this.grounded && !this.swordDrawn) {
      this.swordDrawn = true;
      this.zone = ZONE.MID;
      sound.swordDraw();
      if (guard && guard.rank === 'shadow' && guard.state === 'peaceful') {
        guard.state = 'duel';
      }
    }

    // Sword Attack state
    if (this.state === 'attack') {
      this.stateTimer -= dt;
      this.vx *= Math.pow(0.04, dt);
      this._moveHorizontal(dt, world);
      if (!this.attackHitDone && this.stateTimer < 0.21 && this.stateTimer > 0.06) {
        this._checkSwordHit(world);
      }
      if (this.stateTimer <= 0) {
        this.state = this.swordDrawn ? 'duel' : 'idle';
      }
      return;
    }

    // Active Parry state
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

    // =========================================================================
    // 3-ZONE TACTICAL DUEL STANCE (ALT / MIG / BAIX)
    // =========================================================================
    if (this.swordDrawn && this.grounded) {
      if (guard) {
        this.dir = guard.x >= this.x ? 1 : -1;
      }

      // Select active guard/attack height cleanly with Up / Neutral / Down (or 1/2/3)
      if (input.up) this.zone = ZONE.HIGH;
      else if (input.down) this.zone = ZONE.LOW;
      else this.zone = ZONE.MID;

      if (input.sheathePressed) {
        this.swordDrawn = false;
        this.sheatheCooldown = 1.6;
        this.state = 'idle';
        if (guard && guard.rank === 'shadow') {
          guard.enterPeaceful(world);
        }
        return;
      }

      if ((input.attackPressed || input.carefulPressed) && this.attackCooldown <= 0) {
        const isRiposte = this.riposteReady > 0;
        this.state = 'attack';
        this.attackZone = this.zone;
        this.stateTimer = isRiposte ? 0.26 : 0.31;
        this.attackCooldown = isRiposte ? 0.28 : 0.42;
        this.attackHitDone = false;
        this.riposteReady = 0;
        this.vx = this.dir * (isRiposte ? 115 : 80);
        sound.swordSwing(isRiposte);
        return;
      }

      if (input.parryPressed) {
        this.state = 'parry';
        this.parryZone = this.zone;
        this.stateTimer = 0.38;
        this.parryWindow = 0.38;
        this.vx = -this.dir * 26;
        return;
      }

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
    } else if (this.grounded) {
      // =======================================================================
      // NORMAL EXPLORATION CONTROLS
      // =======================================================================
      if (input.upPressed && this._tryEnterExitDoor(world)) return;
      if (input.downPressed && this._tryInteractItem(world)) return;
      if (input.downPressed && this._tryClimbDownLedge(world)) return;

      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);

      if (input.down && moveDir === 0) {
        this.state = 'crouch';
        this.vx = 0;
      } else if (input.upPressed || input.parryPressed) {
        // Jump (Up / W / Space when not in duel)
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
      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (moveDir !== 0 && Math.abs(this.vx) < 95) {
        this.vx += moveDir * 140 * dt;
      }

      if ((input.up || input.careful || input.parry) && this.vy > -180 && this.vy < 260) {
        if (this._tryGrabLedge(world)) return;
      }

      const grav = this.featherTimer > 0 && this.vy > 0 ? GRAVITY * 0.24 : GRAVITY;
      const maxFall = this.featherTimer > 0 ? 150 : MAX_FALL_SPEED;
      this.vy = Math.min(maxFall, this.vy + grav * dt);
      this.state = this.vy < 0 ? 'jump' : 'fall';
    }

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
        this.die(world, "Has caigut a l'abisme de les masmorres!");
      }
    }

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

    if (this.vy < 0) {
      const headY = this.y - PRINCE_H;
      const headRow = Math.floor(headY / TILE_H);
      if (headRow >= 0 && headRow < ROWS) {
        const ch = world.getTile(world.curRx, world.curRy, col, headRow);
        const ceilBottom = floorY(headRow) + 14;
        if ((hasFloor(ch) || isWall(ch)) && headY < ceilBottom && prevY - PRINCE_H >= ceilBottom - 16) {
          this.y = ceilBottom + PRINCE_H;
          this.vy = 20;
          // Classic 1989 mechanic: bumping a cracked loose ceiling tile from below dislodges it!
          if (ch === TILE.LOOSE) {
            const lt = world.loose.get(keyOf(world.curRx, world.curRy, col, headRow));
            if (lt && !lt.shaking && !lt.fallen) {
              lt.shaking = true;
              sound.looseShake();
              world.spawnParticles(world.curRx, world.curRy, col * TILE_W + TILE_W * 0.5, ceilBottom, 6, {
                color: '#b8946a', speedMin: 15, speedMax: 55, vyBias: 20, life: 0.4,
              });
            }
          }
        }
      } else if (headRow === -1 && world.curRy > 0) {
        // Bumping row 2 of the room directly above!
        const ch = world.getTile(world.curRx, world.curRy - 1, col, 2);
        if (ch === TILE.LOOSE) {
          const lt = world.loose.get(keyOf(world.curRx, world.curRy - 1, col, 2));
          if (lt && !lt.shaking && !lt.fallen) {
            lt.shaking = true;
            sound.looseShake();
            world.spawnParticles(world.curRx, world.curRy, col * TILE_W + TILE_W * 0.5, 8, 6, {
              color: '#b8946a', speedMin: 15, speedMax: 55, vyBias: 30, life: 0.4,
            });
          }
        }
      }
    }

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
    const handY = this.y - PRINCE_H - 18;
    const dirsToCheck = [this.dir, -this.dir];

    const candidates = [
      { ry: world.curRy, row: 0, fy: floorY(0) },
      { ry: world.curRy, row: 1, fy: floorY(1) },
      { ry: world.curRy, row: 2, fy: floorY(2) },
    ];
    if (world.curRy > 0) {
      candidates.unshift({ ry: world.curRy - 1, row: 2, fy: floorY(2) - VIEW_H });
    }

    for (const cand of candidates) {
      if (Math.abs(handY - cand.fy) > 26) continue;

      const curCol = Math.max(0, Math.min(COLS - 1, Math.floor(this.x / TILE_W)));
      const aboveMe = world.getTile(world.curRx, cand.ry, curCol, cand.row);
      if (aboveMe !== TILE.AIR) continue;

      for (const d of dirsToCheck) {
        const ledgeCol = curCol + d;
        if (ledgeCol < 0 || ledgeCol >= COLS) continue;
        const ledgeTile = world.getTile(world.curRx, cand.ry, ledgeCol, cand.row);
        if (!hasFloor(ledgeTile)) continue;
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

    for (const d of [this.dir, -this.dir]) {
      const dropCol = col + d;
      if (dropCol < 0 || dropCol >= COLS) continue;
      if (world.getTile(world.curRx, world.curRy, dropCol, r) !== TILE.AIR) continue;
      const edgeX = d === 1 ? dropCol * TILE_W : (dropCol + 1) * TILE_W;
      if (Math.abs(this.x - edgeX) <= 28) {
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
          world.showMessage('Has recuperat la teva espasa! ↑/↓ apunta, F ataca, Espai para.', 4.5);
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
          this.featherTimer = 20;
          sound.potion(true);
          world.showMessage('Poció de Ploma: caiguda suau durant 20 segons!', 3.6);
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
    world.showMessage("La porta està tancada! Cerca la llosa que l'obre.", 2.5);
    return false;
  }

  _checkSwordHit(world) {
    for (const g of world.guards) {
      if (!g.alive || g.rx !== world.curRx || g.ry !== world.curRy) continue;
      if (Math.abs(g.y - this.y) > 36) continue;
      const dx = (g.x - this.x) * this.dir;
      if (dx > 10 && dx < 76) {
        this.attackHitDone = true;

        // If guard is staggered from a Perfect Parry, hit ALWAYS lands cleanly (bonus riposte!)
        if (g.state === 'stagger') {
          g.takeDamage(1, this.dir, world, true);
          world.spawnFloatingText(world.curRx, world.curRy, g.x, g.y - 72, 'CONTRAATAC!', '#ffe27a');
          return;
        }

        // Prevent free windup-interrupt mashing!
        if (g.state === 'windup' || g.state === 'attack') {
          if (g.isHeavyAttack) {
            sound.swordBlock();
            const midX = (this.x + g.x) * 0.5;
            world.spawnParticles(world.curRx, world.curRy, midX, this.y - 40, 10, {
              color: '#ff6b4d', speedMin: 50, speedMax: 140, life: 0.25,
            });
            world.spawnFloatingText(world.curRx, world.curRy, midX, this.y - 72, 'COP IMPARABLE! (ESPAI)', '#ff7c4d');
            return;
          }
          sound.swordParry();
          this.vx = -this.dir * 95;
          g.vx = -g.dir * 55;
          this.attackCooldown = Math.max(this.attackCooldown, 0.34);
          const midX = (this.x + g.x) * 0.5;
          world.spawnParticles(world.curRx, world.curRy, midX, this.y - 40, 14, {
            color: '#fff4a8', speedMin: 60, speedMax: 170, life: 0.3,
          });
          world.spawnFloatingText(world.curRx, world.curRy, midX, this.y - 68, 'XOC!', '#ffe699');
          return;
        }

        // Check if guard blocks our attack zone!
        const sameZone = g.guardZone === this.attackZone;
        const canBlock = g.state === 'duel' || g.state === 'parry';
        const blockRoll = sameZone ? g.zoneBlockChance : g.offZoneParryChance;

        if (canBlock && Math.random() < blockRoll) {
          g.triggerParry(world, this, this.attackZone);
        } else {
          g.takeDamage(1, this.dir, world, false);
          // Guard learns from getting hit and immediately shifts guard toward that zone!
          g.guardZone = this.attackZone;
          g.stanceTimer = g.stanceInterval * 0.7;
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

    if (this.grounded) {
      const lt = world.loose.get(k);
      if (lt && !lt.shaking && !lt.fallen) {
        lt.shaking = true;
        sound.looseShake();
      }
    }

    const sp = world.spikes.get(k);
    if (sp && this.grounded) {
      const tileCenter = col * TILE_W + TILE_W * 0.5;
      if (Math.abs(this.x - tileCenter) < 22) {
        const movingFast = Math.abs(this.vx) > WALK_SPEED + 15 && !input.careful;
        if (movingFast) {
          if (sp.timer <= 0) sound.spikes();
          sp.timer = 1.6;
          sp.ext = 1;
          this.die(world, "Les punxes t'han travessat! Fes servir Shift o salta.");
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
        this.die(world, "La guillotina t'ha partit en dos!");
        return;
      }
    }

    // Magic Mirror (Level 4 — spawns your Shadow Double!)
    const mirror = world.mirrors.get(k);
    if (mirror && !mirror.broken) {
      const mx = col * TILE_W + TILE_W * 0.5;
      if (Math.abs(this.x - mx) < 16 && Math.abs(this.y - floorY(row)) < 48) {
        mirror.broken = true;
        mirror.flash = 1.0;
        sound.mirrorShatter();
        world.screenShake = 7;
        world.roomFlash = 0.45;
        world.spawnParticles(world.curRx, world.curRy, mx, floorY(row) - 42, 28, {
          color: '#d9c2ff',
          speedMin: 55,
          speedMax: 210,
          vyBias: -65,
          life: 0.75,
          size: 3.2,
        });
        world.spawnFloatingText(world.curRx, world.curRy, mx, floorY(row) - 76, 'EL TEU DOBLE!', '#dfc2ff');
        world.showMessage('El Mirall Màgic s\'ha trencat! El teu Doble ha escapat!', 4.4);
        world.shadowActors.push({
          kind: 'escape',
          rx: world.curRx,
          ry: world.curRy,
          x: mx + 22,
          y: floorY(row),
          dir: -1,
          timer: 0,
          animTime: 0,
          active: true,
        });
      }
    }
  }
}

const GUARD_PROFILES = {
  guard: {
    hp: 3,
    speed: 72,
    windup: 0.41,
    heavyChance: 0.08,
    comboChance: 0.12,
    zoneBlockChance: 0.86,
    offZoneParryChance: 0.18,
    riposteChance: 0.48,
    stanceInterval: 1.05,
    attackCd: 0.66,
  },
  captain: {
    hp: 4,
    speed: 80,
    windup: 0.36,
    heavyChance: 0.28,
    comboChance: 0.32,
    zoneBlockChance: 0.92,
    offZoneParryChance: 0.25,
    riposteChance: 0.68,
    stanceInterval: 0.78,
    attackCd: 0.56,
  },
  skeleton: {
    hp: 4,
    speed: 88,
    windup: 0.32,
    heavyChance: 0.20,
    comboChance: 0.42,
    zoneBlockChance: 0.88,
    offZoneParryChance: 0.28,
    riposteChance: 0.72,
    stanceInterval: 0.62,
    attackCd: 0.48,
  },
  veteran: {
    hp: 5,
    speed: 84,
    windup: 0.34,
    heavyChance: 0.38,
    comboChance: 0.48,
    zoneBlockChance: 0.95,
    offZoneParryChance: 0.32,
    riposteChance: 0.78,
    stanceInterval: 0.65,
    attackCd: 0.52,
  },
  fat_guard: {
    hp: 7,
    speed: 62,
    windup: 0.44,
    heavyChance: 0.62,
    comboChance: 0.52,
    zoneBlockChance: 0.98,
    offZoneParryChance: 0.36,
    riposteChance: 0.86,
    stanceInterval: 0.72,
    attackCd: 0.54,
  },
  shadow: {
    hp: 4,
    speed: 84,
    windup: 0.35,
    heavyChance: 0,
    comboChance: 0.35,
    zoneBlockChance: 0.92,
    offZoneParryChance: 0.30,
    riposteChance: 0.70,
    stanceInterval: 0.62,
    attackCd: 0.56,
  },
  vizier: {
    hp: 8,
    speed: 88,
    windup: 0.32,
    heavyChance: 0.52,
    comboChance: 0.64,
    zoneBlockChance: 0.96,
    offZoneParryChance: 0.36,
    riposteChance: 0.86,
    stanceInterval: 0.58,
    attackCd: 0.46,
  },
};

export class Guard {
  constructor(rx, ry, def) {
    this.rx = rx;
    this.ry = ry;
    this.x = def.col * TILE_W + TILE_W * 0.5;
    this.y = floorY(def.row);
    this.homeX = this.x;
    this.homeDir = def.dir ?? -1;
    this.dir = this.homeDir;
    this.rank = def.rank || 'guard';
    const prof = GUARD_PROFILES[this.rank] || GUARD_PROFILES.guard;

    this.hp = def.hp ?? prof.hp;
    this.maxHp = this.hp;
    this.name = def.name || 'Guàrdia';
    this.alive = true;
    this.merged = false;

    this.state = 'idle'; // idle, duel, windup, attack, parry, hurt, stagger, peaceful, dead
    this.stateTimer = 0;
    this.attackCooldown = 0.65;
    this.attackHitDone = false;
    this.animTime = Math.random() * 5;
    this.vx = 0;
    this.stepAccum = 0;

    // 3-zone tactical combat properties
    this.guardZone = ZONE.MID;
    this.attackZone = ZONE.MID;
    this.isHeavyAttack = false;
    this.stanceInterval = prof.stanceInterval;
    this.stanceTimer = prof.stanceInterval;

    this.moveSpeed = prof.speed;
    this.windupDur = prof.windup;
    this.heavyChance = prof.heavyChance;
    this.comboChance = prof.comboChance || 0;
    this.zoneBlockChance = prof.zoneBlockChance;
    this.offZoneParryChance = prof.offZoneParryChance;
    this.riposteChance = prof.riposteChance;
    this.baseAttackCd = prof.attackCd;
    this.pendingRiposte = false;
    this.comboLeft = 0;
  }

  triggerParry(world, prince, incomingZone) {
    this.guardZone = incomingZone;
    this.state = 'parry';
    this.stateTimer = 0.22;
    this.vx = -this.dir * (this.rank === 'fat_guard' ? 14 : 36);
    prince.vx = -prince.dir * (this.rank === 'fat_guard' ? 125 : 85);
    // Recoil on Prince prevents mashing F through a guard's block!
    prince.attackCooldown = Math.max(prince.attackCooldown, 0.32);
    this.pendingRiposte = Math.random() < this.riposteChance;
    sound.swordBlock();

    const midX = (this.x + prince.x) * 0.5;
    const sparkY = incomingZone === ZONE.HIGH ? this.y - 54 : incomingZone === ZONE.LOW ? this.y - 24 : this.y - 40;
    world.spawnParticles(this.rx, this.ry, midX, sparkY, 12, {
      color: '#fff0a8',
      speedMin: 55,
      speedMax: 165,
      vyBias: -35,
      life: 0.3,
      size: 2.4,
    });
    world.spawnFloatingText(this.rx, this.ry, midX, sparkY - 18, 'BLOQUEJAT!', '#d6c8b2');
  }

  enterPeaceful(world) {
    if (!this.alive || this.rank !== 'shadow') return;
    this.state = 'peaceful';
    this.vx = 0;
    sound.swordDraw();
    world.spawnFloatingText(this.rx, this.ry, this.x, this.y - 74, 'CAMINA CAP A ELL...', '#e6d1ff');
    world.showMessage('El teu Doble també enfunda l\'espasa! Camina cap a ell per fusionar-vos!', 4.2);
  }

  takeDamage(amount, knockDir, world, heavy = false) {
    if (!this.alive) return;

    // Iconic 1989 Shadow Prince Shared Pain rule!
    if (this.rank === 'shadow') {
      const p = world.prince;
      // Cannot kill your own Shadow with a sword — both share every wound!
      this.hp = Math.max(1, this.hp - amount);
      sound.hit(heavy);
      world.screenShake = 6;
      world.spawnParticles(this.rx, this.ry, this.x, this.y - 38, 16, {
        color: '#c285ff',
        speedMin: 45,
        speedMax: 155,
        vyBias: -45,
        life: 0.48,
      });
      world.spawnFloatingText(this.rx, this.ry, (this.x + p.x) * 0.5, this.y - 74, 'SOU UN DE SOL! (Q)', '#e2b8ff');
      world.showMessage("Cada ferida al teu Doble et fereix a tu! Enfundeu l'espasa (Q)!", 4.5);
      this.state = 'hurt';
      this.stateTimer = 0.34;
      this.vx = knockDir * 85;
      // Mirror the pain back onto the Prince (leaving at least 1 HP on first clue if at >1 HP, or hurting normally!)
      if (p.alive) {
        p.invulnTimer = 0;
        p.takeDamage(1, -knockDir, world, 'Has intentat matar la teva pròpia ombra!');
      }
      return;
    }

    this.hp = Math.max(0, this.hp - amount);
    sound.hit(heavy);
    world.screenShake = heavy ? 6 : 4;
    world.spawnParticles(this.rx, this.ry, this.x, this.y - 38, 14, {
      color: this.rank === 'skeleton' ? '#ebe4d1' : '#ff5c4a',
      speedMin: 40,
      speedMax: 145,
      vyBias: -45,
      life: 0.42,
    });

    if (this.hp <= 0) {
      this.alive = false;
      this.state = 'dead';
      this.stateTimer = 0;
      this.vx = knockDir * 60;
      world.showMessage(`Has derrotat: ${this.name}!`, 2.8);
    } else {
      // Short recovery prevents stunlock-mashing; guard immediately raises active defense!
      this.state = 'hurt';
      this.stateTimer = 0.19;
      this.vx = knockDir * (this.rank === 'fat_guard' ? 48 : 88);
      this.attackCooldown = Math.min(this.attackCooldown, 0.28);
      this.comboLeft = 0;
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

    // Shadow Prince peaceful merge check!
    if (this.rank === 'shadow' && this.state === 'peaceful') {
      this.dir = dx >= 0 ? 1 : -1;
      // Walk gently toward Prince if Prince walks near without sword
      if (prince.alive && sameFloor && !prince.swordDrawn) {
        if (dist < 130 && dist > 18) {
          this.vx = this.dir * 44;
          this._stepHorizontal(dt, world);
        } else {
          this.vx = 0;
        }
        if (dist <= 26) {
          // MERGE!
          this.alive = false;
          this.merged = true;
          this.state = 'dead';
          sound.shadowMerge();
          world.roomFlash = 0.72;
          world.screenShake = 5;
          const mx = (this.x + prince.x) * 0.5;
          world.spawnParticles(this.rx, this.ry, mx, this.y - 36, 36, {
            color: '#fff0b3',
            speedMin: 40,
            speedMax: 210,
            vyBias: -75,
            life: 0.85,
            size: 3.4,
          });
          world.spawnParticles(this.rx, this.ry, mx, this.y - 36, 22, {
            color: '#c98aff',
            speedMin: 30,
            speedMax: 160,
            vyBias: -60,
            life: 0.75,
            size: 3,
          });
          prince.maxHp = Math.min(8, prince.maxHp + 1);
          prince.hp = prince.maxHp;
          prince.sheatheCooldown = 0;
          world.spawnFloatingText(this.rx, this.ry, mx, this.y - 76, 'FUSIÓ COMPLETA! +1 ♥', '#fff29e');
          world.showMessage("T'has fusionat amb el teu Doble! +1 Vida Màxima i salut restaurada!", 4.8);
          return;
        }
      }
      return;
    }

    if (this.state === 'hurt') {
      this.stateTimer -= dt;
      this._stepHorizontal(dt, world);
      this.vx *= Math.pow(0.05, dt);
      if (this.stateTimer <= 0) this.state = 'duel';
      return;
    }

    if (this.state === 'stagger') {
      this.stateTimer -= dt;
      this._stepHorizontal(dt, world);
      this.vx *= Math.pow(0.05, dt);
      if (this.stateTimer <= 0) {
        this.state = 'duel';
        this.guardZone = randomOtherZone(this.guardZone);
      }
      return;
    }

    if (this.state === 'parry') {
      this.stateTimer -= dt;
      this._stepHorizontal(dt, world);
      this.vx *= Math.pow(0.05, dt);
      if (this.stateTimer <= 0) {
        if (this.pendingRiposte && prince.alive && dist < 86) {
          this.pendingRiposte = false;
          this._startWindup(prince, true);
        } else {
          this.pendingRiposte = false;
          this.state = 'duel';
        }
      }
      return;
    }

    if (this.state === 'windup') {
      this.stateTimer -= dt;
      this.vx = 0;
      if (this.stateTimer <= 0) {
        this.state = 'attack';
        this.stateTimer = this.isHeavyAttack ? 0.34 : 0.28;
        this.attackHitDone = false;
        this.vx = this.dir * (this.isHeavyAttack ? 110 : 80);
        sound.swordSwing(this.isHeavyAttack);
      }
      return;
    }

    if (this.state === 'attack') {
      this.stateTimer -= dt;
      this._stepHorizontal(dt, world);
      this.vx *= Math.pow(0.05, dt);
      if (!this.attackHitDone && this.stateTimer < 0.22 && this.stateTimer > 0.06) {
        const pdx = (prince.x - this.x) * this.dir;
        const reach = this.rank === 'fat_guard' ? 76 : 68;
        if (prince.alive && sameFloor && pdx > 8 && pdx < reach) {
          this.attackHitDone = true;
          const midX = (this.x + prince.x) * 0.5;
          const sparkY = this.attackZone === ZONE.HIGH ? this.y - 54 : this.attackZone === ZONE.LOW ? this.y - 24 : this.y - 40;

          // 1. Check Prince ACTIVE PERFECT PARRY in matching zone!
          if (prince.state === 'parry' && prince.parryWindow > 0 && prince.dir === -this.dir && prince.parryZone === this.attackZone) {
            sound.swordParry();
            this.state = 'stagger';
            this.stateTimer = 0.88;
            this.vx = -this.dir * (this.rank === 'fat_guard' ? 70 : 105);
            prince.attackCooldown = 0.04;
            prince.riposteReady = 0.85;
            world.screenShake = 5;
            world.spawnParticles(this.rx, this.ry, midX, sparkY, 22, {
              color: '#fff4a3',
              speedMin: 80,
              speedMax: 220,
              vyBias: -50,
              life: 0.42,
              size: 2.8,
            });
            world.spawnFloatingText(this.rx, this.ry, midX, sparkY - 22, 'PARADA PERFECTA!', '#ffe67a');
            return;
          }

          // 2. Check Prince PASSIVE GUARD BLOCK in matching zone!
          if (prince.state === 'duel' && prince.dir === -this.dir && prince.zone === this.attackZone) {
            if (this.isHeavyAttack) {
              // Heavy strikes smash through passive guard (1 dmg + knockback; must active parry!)
              sound.swordBlock();
              prince.takeDamage(1, this.dir, world, `El cop pesat de ${this.name} t'ha trencat la guàrdia!`, true);
              world.spawnFloatingText(this.rx, this.ry, prince.x, prince.y - 76, 'GUÀRDIA TRENCADA! (ESPAI)', '#ff8c42');
            } else {
              sound.swordBlock();
              prince.vx = this.dir * 85;
              this.vx = -this.dir * 35;
              world.spawnParticles(this.rx, this.ry, midX, sparkY, 10, {
                color: '#d9e6f2',
                speedMin: 45,
                speedMax: 130,
                vyBias: -30,
                life: 0.25,
                size: 2.2,
              });
              world.spawnFloatingText(this.rx, this.ry, midX, sparkY - 18, 'ATURAT', '#cbe4ff');
            }
            return;
          }

          // 3. Clean Hit!
          const dmg = this.isHeavyAttack ? 2 : 1;
          prince.takeDamage(dmg, this.dir, world, `${this.name} t'ha derrotat!`, this.isHeavyAttack);
        }
      }
      if (this.stateTimer <= 0) {
        if (this.comboLeft > 0 && prince.alive && sameFloor && dist < 82) {
          // Chain a rapid 2nd strike at a DIFFERENT height!
          this.comboLeft -= 1;
          this._startWindup(prince, true, true);
        } else {
          this.state = 'duel';
          this.isHeavyAttack = false;
          this.attackCooldown = this.baseAttackCd * (0.82 + Math.random() * 0.32);
          this.guardZone = randomOtherZone(this.guardZone);
        }
      }
      return;
    }

    // DUEL ENGAGEMENT (don't camp edges/traps when separated from Prince!)
    const pathBlocked = this._hasHazardBetween(world, this.x, prince.x);
    if (prince.alive && sameFloor && dist < 260 && !pathBlocked) {
      this.state = 'duel';
      this.dir = dx >= 0 ? 1 : -1;

      if (!prince.hasSword && dist < 135 && world.messageTimer <= 0.1) {
        world.showMessage("No tens espasa! Fuig cap a l'oest per trobar-ne una!", 2.6);
      }

      this.stanceTimer -= dt;
      if (this.stanceTimer <= 0) {
        this.stanceTimer = this.stanceInterval * (0.75 + Math.random() * 0.4);
        const trackChance = this.rank === 'guard' ? 0.55 : 0.80;
        if (Math.random() < trackChance) {
          this.guardZone = prince.zone;
        } else {
          this.guardZone = randomOtherZone(this.guardZone);
        }
      }

      const engageDist = this.rank === 'fat_guard' ? 68 : 62;
      if (dist <= engageDist && this.attackCooldown <= 0) {
        this._startWindup(prince, false);
        return;
      }

      if (dist > engageDist - 4) {
        this.vx = this.dir * this.moveSpeed;
      } else if (dist < 38) {
        this.vx = -this.dir * 42;
      } else {
        this.vx = 0;
      }

      if (Math.abs(this.vx) > 5) {
        this.stepAccum += Math.abs(this.vx) * dt;
        if (this.stepAccum > 32) {
          this.stepAccum = 0;
          if (this.rank === 'fat_guard') sound.heavyStep();
        }
      }
      this._stepHorizontal(dt, world);
    } else {
      // Return cleanly to home patrol position so guards don't block ledges or traps!
      this.state = 'idle';
      const hdx = this.homeX - this.x;
      if (Math.abs(hdx) > 6) {
        this.dir = hdx > 0 ? 1 : -1;
        this.vx = this.dir * (this.moveSpeed * 0.72);
        this._stepHorizontal(dt, world);
      } else {
        this.x = this.homeX;
        this.dir = this.homeDir;
        this.vx = 0;
      }
    }
  }

  _hasHazardBetween(world, x1, x2) {
    const row = Math.max(0, Math.min(ROWS - 1, Math.floor((this.y - 6) / TILE_H)));
    const c1 = Math.max(0, Math.min(COLS - 1, Math.floor(Math.min(x1, x2) / TILE_W)));
    const c2 = Math.max(0, Math.min(COLS - 1, Math.floor(Math.max(x1, x2) / TILE_W)));
    for (let c = c1; c <= c2; c++) {
      const ch = world.getTile(this.rx, this.ry, c, row);
      if (!hasFloor(ch) || isWall(ch) || ch === TILE.SPIKES || ch === TILE.CHOMPER) {
        return true;
      }
      if (ch === TILE.GATE && world.isBlockingGate(this.rx, this.ry, c, row)) {
        return true;
      }
    }
    return false;
  }

  _startWindup(prince, isRiposte, isComboFollowup = false) {
    if (isComboFollowup) {
      this.attackZone = randomOtherZone(this.attackZone);
    } else if (this.rank === 'guard' && Math.random() < 0.4) {
      this.attackZone = ZONES[Math.floor(Math.random() * ZONES.length)];
    } else if (Math.random() < 0.78) {
      this.attackZone = randomOtherZone(prince.zone);
    } else {
      this.attackZone = prince.zone;
    }
    this.guardZone = this.attackZone;
    this.isHeavyAttack = (!isRiposte || isComboFollowup) && Math.random() < this.heavyChance;
    if (!isRiposte && !isComboFollowup) {
      this.comboLeft = Math.random() < this.comboChance ? 1 : 0;
    }
    this.state = 'windup';
    this.stateTimer = this.isHeavyAttack
      ? this.windupDur + 0.14
      : (isRiposte || isComboFollowup ? Math.max(0.28, this.windupDur - 0.05) : this.windupDur);
    this.vx = 0;
  }

  _stepHorizontal(dt, world) {
    if (this.vx === 0) return;
    const nextX = this.x + this.vx * dt;
    const row = Math.max(0, Math.min(ROWS - 1, Math.floor((this.y - 6) / TILE_H)));
    const probeX = nextX + (this.vx > 0 ? 24 : -24);
    const col = Math.floor(probeX / TILE_W);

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
