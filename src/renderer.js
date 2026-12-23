import {
  COLS,
  ROWS,
  TILE_W,
  TILE_H,
  VIEW_W,
  VIEW_H,
  HUD_H,
  CANVAS_W,
  CANVAS_H,
  FLOOR_THICKNESS,
  TILE,
  floorY,
  hasFloor,
  isWall,
} from './constants.js';
import { keyOf } from './entities.js';

const PALETTES = {
  dungeon: {
    bgTop: '#1d1410',
    bgBot: '#120b08',
    brickA: '#2a1d16',
    brickB: '#231711',
    mortar: '#140c08',
    pillar: '#3d2a1f',
    wallFront: '#5a3d2b',
    wallLit: '#78543c',
    wallDark: '#2f1e14',
    floorTop: '#9c7350',
    floorFront: '#6e4c32',
    floorEdge: '#c4966a',
    archTrim: '#8b6340',
    torchGlow: 'rgba(255, 154, 48, 0.24)',
  },
  palace: {
    bgTop: '#181426',
    bgBot: '#0f0c18',
    brickA: '#241f38',
    brickB: '#1d182e',
    mortar: '#110e1c',
    pillar: '#352d4f',
    wallFront: '#4f426e',
    wallLit: '#6c5c94',
    wallDark: '#29213c',
    floorTop: '#8e7ba8',
    floorFront: '#5d4d75',
    floorEdge: '#b9a6d4',
    archTrim: '#a68752',
    torchGlow: 'rgba(255, 184, 77, 0.24)',
  },
  tower: {
    bgTop: '#241315',
    bgBot: '#140a0c',
    brickA: '#361c1f',
    brickB: '#2b1518',
    mortar: '#180b0d',
    pillar: '#4f282a',
    wallFront: '#6b3634',
    wallLit: '#8f4d45',
    wallDark: '#381919',
    floorTop: '#b58453',
    floorFront: '#7d5331',
    floorEdge: '#e3b578',
    archTrim: '#d49d46',
    torchGlow: 'rgba(255, 175, 58, 0.28)',
  },
};

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
  }

  render(world, remainingSeconds, dt) {
    this.time += dt;
    const ctx = this.ctx;
    const pal = PALETTES[world.def.palette] || PALETTES.dungeon;
    const room = world.getRoom(world.curRx, world.curRy);

    ctx.save();
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle screen shake on impacts
    if (world.screenShake > 0.1) {
      const sx = (Math.random() - 0.5) * world.screenShake;
      const sy = (Math.random() - 0.5) * world.screenShake;
      ctx.translate(sx, sy);
    }

    // Clip to dungeon viewport
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_W, VIEW_H);
    ctx.clip();

    this._drawBackdrop(ctx, pal, room);
    this._drawTorches(ctx, pal, room);
    this._drawDoorsAndBackMechanisms(ctx, pal, world, room);
    this._drawTiles(ctx, pal, world, room);
    this._drawItems(ctx, world);
    this._drawFallingTiles(ctx, pal, world);

    // Draw Guards
    for (const g of world.guards) {
      if (g.rx === world.curRx && g.ry === world.curRy) {
        this._drawGuard(ctx, g);
      }
    }

    // Draw Prince
    this._drawPrince(ctx, world.prince);

    // Foreground blades (chompers & iron gates)
    this._drawForegroundMechanisms(ctx, world, room);

    // Particles
    this._drawParticles(ctx, world);

    // Soft room transition vignette flash
    if (world.roomFlash > 0) {
      ctx.fillStyle = `rgba(10, 6, 4, ${world.roomFlash * 0.7})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    ctx.restore();
    ctx.restore();

    // Classic bottom status HUD
    this._drawHUD(ctx, world, remainingSeconds);
  }

  _drawBackdrop(ctx, pal, room) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, pal.bgTop);
    grad.addColorStop(1, pal.bgBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Stone masonry background pattern per story
    for (let r = 0; r < ROWS; r++) {
      const y0 = r * TILE_H;
      const brickH = 18;
      for (let by = y0; by < y0 + TILE_H; by += brickH) {
        const offset = Math.floor((by - y0) / brickH) % 2 === 0 ? 0 : 18;
        for (let bx = -offset; bx < VIEW_W; bx += 36) {
          const hash = ((bx * 13 + by * 7 + r * 31) & 7);
          ctx.fillStyle = hash < 3 ? pal.brickA : pal.brickB;
          ctx.fillRect(bx + 1, by + 1, 34, brickH - 2);
        }
      }

      // Decorative recessed Persian arches on background wall
      for (let c = 1; c < COLS; c += 3) {
        const ch = room.tiles[r][c];
        if (ch === TILE.WALL || ch === TILE.EXIT || ch === TILE.START) continue;
        const ax = c * TILE_W + TILE_W * 0.5;
        const ay = floorY(r) - 18;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        ctx.beginPath();
        ctx.moveTo(ax - 18, ay);
        ctx.lineTo(ax - 18, ay - 38);
        ctx.quadraticCurveTo(ax - 18, ay - 62, ax, ay - 70);
        ctx.quadraticCurveTo(ax + 18, ay - 62, ax + 18, ay - 38);
        ctx.lineTo(ax + 18, ay);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 215, 160, 0.06)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Subtle vertical stone pillars every few tiles
      for (let c = 0; c <= COLS; c += 5) {
        const px = c * TILE_W - 6;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        ctx.fillRect(px, y0, 12, TILE_H);
      }
    }
  }

  _drawTorches(ctx, pal, room) {
    if (!room.torches) return;
    for (const t of room.torches) {
      const tx = t.col * TILE_W + TILE_W * 0.5;
      const ty = floorY(t.row) - 54;
      const flicker = Math.sin(this.time * 13 + t.col * 2.7 + t.row) * 0.1 + Math.sin(this.time * 23 + t.col) * 0.05;

      // Warm radial light pool
      const radius = 84 + flicker * 24;
      const glow = ctx.createRadialGradient(tx, ty - 8, 4, tx, ty - 8, radius);
      glow.addColorStop(0, pal.torchGlow);
      glow.addColorStop(0.55, 'rgba(235, 118, 30, 0.08)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(tx, ty - 8, radius, 0, Math.PI * 2);
      ctx.fill();

      // Iron wall bracket
      ctx.fillStyle = '#382c26';
      ctx.fillRect(tx - 3, ty, 6, 18);
      ctx.fillStyle = '#57463c';
      ctx.fillRect(tx - 6, ty - 2, 12, 4);

      // Animated layered flame
      const fh = 14 + flicker * 14;
      ctx.fillStyle = '#ff6b1a';
      ctx.beginPath();
      ctx.moveTo(tx - 5, ty - 2);
      ctx.quadraticCurveTo(tx - 6, ty - fh * 0.7, tx + flicker * 6, ty - fh - 4);
      ctx.quadraticCurveTo(tx + 6, ty - fh * 0.7, tx + 5, ty - 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffe27a';
      ctx.beginPath();
      ctx.moveTo(tx - 2.5, ty - 2);
      ctx.quadraticCurveTo(tx, ty - fh * 0.85, tx + 2.5, ty - 2);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawDoorsAndBackMechanisms(ctx, pal, world, room) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = room.tiles[r][c];
        const x = c * TILE_W;
        const fy = floorY(r);

        if (ch === TILE.START) {
          this._drawArchedDoor(ctx, pal, x + TILE_W * 0.5, fy, 0, false);
        } else if (ch === TILE.EXIT) {
          const gate = world.gates.get(keyOf(world.curRx, world.curRy, c, r));
          this._drawArchedDoor(ctx, pal, x + TILE_W * 0.5, fy, gate ? gate.open : 0, true);
        }
      }
    }
  }

  _drawArchedDoor(ctx, pal, cx, fy, openRatio, isExit) {
    const w = 44;
    const h = 76;

    // Ornate stone outer frame
    ctx.fillStyle = pal.archTrim;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 - 5, fy);
    ctx.lineTo(cx - w / 2 - 5, fy - h + 22);
    ctx.quadraticCurveTo(cx - w / 2 - 5, fy - h - 4, cx, fy - h - 10);
    ctx.quadraticCurveTo(cx + w / 2 + 5, fy - h - 4, cx + w / 2 + 5, fy - h + 22);
    ctx.lineTo(cx + w / 2 + 5, fy);
    ctx.closePath();
    ctx.fill();

    // Inner dark doorway (stairs ascending for Exit!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, fy);
    ctx.lineTo(cx - w / 2, fy - h + 22);
    ctx.quadraticCurveTo(cx - w / 2, fy - h, cx, fy - h - 4);
    ctx.quadraticCurveTo(cx + w / 2, fy - h, cx + w / 2, fy - h + 22);
    ctx.lineTo(cx + w / 2, fy);
    ctx.closePath();
    ctx.clip();

    if (isExit) {
      // Glowing golden staircase behind exit door
      const g = ctx.createLinearGradient(cx, fy - h, cx, fy);
      g.addColorStop(0, '#ffd87a');
      g.addColorStop(0.5, '#7a4b21');
      g.addColorStop(1, '#1c1008');
      ctx.fillStyle = g;
      ctx.fillRect(cx - w / 2, fy - h - 6, w, h + 6);

      // Stone steps
      for (let s = 0; s < 5; s++) {
        ctx.fillStyle = `rgba(255, 224, 150, ${0.14 + s * 0.06})`;
        ctx.fillRect(cx - w / 2 + s * 3, fy - 12 - s * 11, w - s * 6, 4);
      }
    } else {
      ctx.fillStyle = '#0d0806';
      ctx.fillRect(cx - w / 2, fy - h - 6, w, h + 6);
    }

    // Heavy wooden/iron door shutter sliding upward as openRatio increases
    const shutterBottom = fy - openRatio * (h - 6);
    ctx.fillStyle = isExit ? '#52321e' : '#3a2417';
    ctx.fillRect(cx - w / 2, shutterBottom - h, w, h);

    // Gold rivets & planks on door
    ctx.strokeStyle = '#24140b';
    ctx.lineWidth = 2;
    for (let px = cx - w / 2 + 9; px < cx + w / 2; px += 9) {
      ctx.beginPath();
      ctx.moveTo(px, shutterBottom - h);
      ctx.lineTo(px, shutterBottom);
      ctx.stroke();
    }
    ctx.fillStyle = isExit ? '#d9a441' : '#856542';
    ctx.fillRect(cx - w / 2, shutterBottom - 8, w, 4);
    ctx.restore();

    // Prompt glyph above open exit
    if (isExit && openRatio > 0.78) {
      const bob = Math.sin(this.time * 5) * 3;
      ctx.fillStyle = '#ffe38f';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('▲ ENTRAR', cx, fy - h - 14 + bob);
    }
  }

  _drawTiles(ctx, pal, world, room) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = room.tiles[r][c];
        const x = c * TILE_W;
        const y0 = r * TILE_H;
        const fy = floorY(r);

        if (isWall(ch)) {
          // Thick architectural sandstone block wall
          ctx.fillStyle = pal.wallFront;
          ctx.fillRect(x, y0, TILE_W, TILE_H);
          // Beveled stone courses
          ctx.fillStyle = pal.wallLit;
          ctx.fillRect(x, y0, TILE_W, 4);
          ctx.fillRect(x + 2, y0 + 2, 4, TILE_H - 4);
          ctx.fillStyle = pal.wallDark;
          ctx.fillRect(x + TILE_W - 5, y0, 5, TILE_H);
          ctx.fillRect(x, y0 + TILE_H - 5, TILE_W, 5);
          // Stone block lines
          ctx.strokeStyle = 'rgba(0,0,0,0.32)';
          ctx.lineWidth = 1.5;
          for (let by = y0 + 22; by < y0 + TILE_H; by += 22) {
            ctx.beginPath();
            ctx.moveTo(x, by);
            ctx.lineTo(x + TILE_W, by);
            ctx.stroke();
          }
          continue;
        }

        if (!hasFloor(ch)) continue;

        let shakeX = 0;
        let shakeY = 0;
        if (ch === TILE.LOOSE) {
          const lt = world.loose.get(keyOf(world.curRx, world.curRy, c, r));
          if (lt && lt.shaking) {
            shakeX = (Math.random() - 0.5) * 4;
            shakeY = (Math.random() - 0.5) * 2.5;
          }
        }

        const fx = x + shakeX;
        const py = fy + shakeY;

        // 3D top depth lip (classic PoP perspective)
        ctx.fillStyle = pal.floorTop;
        ctx.beginPath();
        ctx.moveTo(fx, py);
        ctx.lineTo(fx + 5, py - 6);
        ctx.lineTo(fx + TILE_W + 5, py - 6);
        ctx.lineTo(fx + TILE_W, py);
        ctx.closePath();
        ctx.fill();

        // Front stone slab face
        ctx.fillStyle = pal.floorFront;
        ctx.fillRect(fx, py, TILE_W, FLOOR_THICKNESS);

        // Highlight & mortar seam
        ctx.fillStyle = pal.floorEdge;
        ctx.fillRect(fx, py, TILE_W, 2);
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.fillRect(fx, py + FLOOR_THICKNESS - 3, TILE_W, 3);
        ctx.fillRect(fx + TILE_W - 1, py, 1, FLOOR_THICKNESS);

        // Cracks for Loose tiles
        if (ch === TILE.LOOSE) {
          ctx.strokeStyle = '#1d120c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(fx + 14, py - 4);
          ctx.lineTo(fx + 22, py + 4);
          ctx.lineTo(fx + 18, py + 12);
          ctx.moveTo(fx + 44, py - 3);
          ctx.lineTo(fx + 39, py + 6);
          ctx.lineTo(fx + 46, py + 13);
          ctx.stroke();
        }

        // Pressure plate raised stone cap
        if (ch === TILE.PLATE_OPEN || ch === TILE.PLATE_CLOSE) {
          const pl = world.plates.get(keyOf(world.curRx, world.curRy, c, r));
          const lift = pl ? (1 - pl.pressDepth) * 4.5 : 4.5;
          ctx.fillStyle = ch === TILE.PLATE_OPEN ? '#d4a359' : '#9c4338';
          ctx.fillRect(fx + 10, py - 4 - lift, TILE_W - 20, 5);
          ctx.fillStyle = '#ffe2a3';
          ctx.fillRect(fx + 10, py - 4 - lift, TILE_W - 20, 1.5);
        }

        // Retractable spikes
        if (ch === TILE.SPIKES) {
          const sp = world.spikes.get(keyOf(world.curRx, world.curRy, c, r));
          const ext = sp ? sp.ext : 0;
          // Dark floor slits (visible warning!)
          ctx.fillStyle = '#0f0907';
          for (let sx = fx + 12; sx <= fx + TILE_W - 12; sx += 13) {
            ctx.fillRect(sx - 3, py - 3, 6, 3);
          }
          // Metallic tips peeking slightly (or fully extended!)
          const spikeH = 5 + ext * 26;
          for (let sx = fx + 12; sx <= fx + TILE_W - 12; sx += 13) {
            ctx.fillStyle = ext > 0.4 ? '#e6eef5' : '#9aa5b0';
            ctx.beginPath();
            ctx.moveTo(sx - 3.5, py - 1);
            ctx.lineTo(sx, py - 1 - spikeH);
            ctx.lineTo(sx + 3.5, py - 1);
            ctx.closePath();
            ctx.fill();
            // Crimson tip glint
            if (ext > 0.6) {
              ctx.fillStyle = '#d93829';
              ctx.fillRect(sx - 1, py - spikeH, 2, 5);
            }
          }
        }
      }
    }
  }

  _drawForegroundMechanisms(ctx, world, room) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = room.tiles[r][c];
        const x = c * TILE_W;
        const fy = floorY(r);
        const topY = r * TILE_H;

        // Portcullis Iron Gate
        if (ch === TILE.GATE) {
          const gate = world.gates.get(keyOf(world.curRx, world.curRy, c, r));
          const open = gate ? gate.open : 0;
          const gateX = x + TILE_W * 0.5;
          const maxH = fy - topY - 4;
          const bottomY = fy - open * (maxH - 12);

          // Stone lintel housing at top
          ctx.fillStyle = '#3a2c24';
          ctx.fillRect(gateX - 10, topY, 20, 10);

          // Iron bars
          ctx.fillStyle = '#6f7c87';
          ctx.fillRect(gateX - 6, topY + 6, 4, Math.max(8, bottomY - topY - 6));
          ctx.fillRect(gateX + 2, topY + 6, 4, Math.max(8, bottomY - topY - 6));

          // Horizontal crossbars & bottom spikes
          ctx.fillStyle = '#48525c';
          for (let by = bottomY - 12; by > topY + 12; by -= 16) {
            ctx.fillRect(gateX - 9, by, 18, 4);
          }
          // Spiked bottom edge
          ctx.fillStyle = '#9aa8b5';
          for (const ox of [-5, 0, 5]) {
            ctx.beginPath();
            ctx.moveTo(gateX + ox - 2, bottomY - 2);
            ctx.lineTo(gateX + ox, bottomY + 5);
            ctx.lineTo(gateX + ox + 2, bottomY - 2);
            ctx.closePath();
            ctx.fill();
          }
        }

        // Slicing Chomper Guillotine
        if (ch === TILE.CHOMPER) {
          const cp = world.chompers.get(keyOf(world.curRx, world.curRy, c, r));
          const closed = cp ? cp.closed : 0;
          const cx = x + TILE_W * 0.5;
          const travel = closed * 20;

          // Left & right stone housings
          ctx.fillStyle = '#40342e';
          ctx.fillRect(cx - 24, fy - 76, 8, 76);
          ctx.fillRect(cx + 16, fy - 76, 8, 76);

          // Left serrated blade moving right
          ctx.fillStyle = '#c4cfd9';
          ctx.beginPath();
          ctx.moveTo(cx - 18, fy - 70);
          ctx.lineTo(cx - 16 + travel, fy - 62);
          ctx.lineTo(cx - 18 + travel * 0.7, fy - 50);
          ctx.lineTo(cx - 14 + travel, fy - 38);
          ctx.lineTo(cx - 18 + travel * 0.7, fy - 26);
          ctx.lineTo(cx - 15 + travel, fy - 14);
          ctx.lineTo(cx - 18, fy - 4);
          ctx.closePath();
          ctx.fill();

          // Right serrated blade moving left
          ctx.fillStyle = '#a2b0bd';
          ctx.beginPath();
          ctx.moveTo(cx + 18, fy - 70);
          ctx.lineTo(cx + 16 - travel, fy - 62);
          ctx.lineTo(cx + 18 - travel * 0.7, fy - 50);
          ctx.lineTo(cx + 14 - travel, fy - 38);
          ctx.lineTo(cx + 18 - travel * 0.7, fy - 26);
          ctx.lineTo(cx + 15 - travel, fy - 14);
          ctx.lineTo(cx + 18, fy - 4);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }

  _drawFallingTiles(ctx, pal, world) {
    for (const ft of world.fallingTiles) {
      if (ft.rx !== world.curRx || ft.ry !== world.curRy) continue;
      ctx.fillStyle = pal.floorTop;
      ctx.fillRect(ft.x + 2, ft.y - 4, TILE_W - 4, 4);
      ctx.fillStyle = pal.floorFront;
      ctx.fillRect(ft.x + 2, ft.y, TILE_W - 4, FLOOR_THICKNESS);
    }
  }

  _drawItems(ctx, world) {
    for (const it of world.items) {
      if (it.collected || it.rx !== world.curRx || it.ry !== world.curRy) continue;
      const pulse = Math.sin(it.bobPhase) * 2.5;
      const x = it.x;
      const y = it.y;

      if (it.type === 'sword') {
        // Gleaming Persian scimitar on ground
        const glow = ctx.createRadialGradient(x, y - 10, 2, x, y - 10, 26);
        glow.addColorStop(0, 'rgba(255, 224, 130, 0.35)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y - 10, 26, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(x, y - 8 + pulse * 0.4);
        ctx.rotate(-0.18);
        // Curved blade
        ctx.strokeStyle = '#eef5ff';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-14, 2);
        ctx.quadraticCurveTo(4, -2, 20, -9);
        ctx.stroke();
        // Gold hilt
        ctx.fillStyle = '#e5b242';
        ctx.fillRect(-16, -3, 4, 10);
        ctx.fillStyle = '#733822';
        ctx.fillRect(-23, 0, 8, 4);
        ctx.restore();

        this._drawItemPrompt(ctx, x, y - 28, '↓ ESPASA');
      } else {
        const isBig = it.type === 'big_potion';
        const isFeather = it.type === 'feather_potion';
        const colMain = isFeather ? '#39b8ff' : isBig ? '#ff5938' : '#d92b2b';
        const colHi = isFeather ? '#b3eeff' : isBig ? '#ffcf80' : '#ff8a80';

        // Glow
        const glow = ctx.createRadialGradient(x, y - 10, 2, x, y - 10, isBig ? 24 : 18);
        glow.addColorStop(0, isFeather ? 'rgba(80,210,255,0.34)' : 'rgba(255,70,50,0.32)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y - 10, isBig ? 24 : 18, 0, Math.PI * 2);
        ctx.fill();

        // Flask body
        const r = isBig ? 8.5 : 6.2;
        ctx.fillStyle = colMain;
        ctx.beginPath();
        ctx.arc(x, y - r - 1, r, 0, Math.PI * 2);
        ctx.fill();
        // Neck
        ctx.fillStyle = '#c4cfd6';
        ctx.fillRect(x - 2.5, y - r * 2 - 5, 5, 5);
        // Glass specular highlight
        ctx.fillStyle = colHi;
        ctx.beginPath();
        ctx.arc(x - r * 0.32, y - r - 2.5, r * 0.28, 0, Math.PI * 2);
        ctx.fill();

        // Rising bubble sparkle
        const by = y - r * 2 - 8 - ((this.time * 18 + it.bobPhase * 5) % 10);
        ctx.fillStyle = colHi;
        ctx.fillRect(x + Math.sin(this.time * 4) * 3, by, 2, 2);

        const label = isFeather ? '↓ PLOMA' : isBig ? '↓ ELIXIR' : '↓ POCIÓ';
        this._drawItemPrompt(ctx, x, y - (isBig ? 28 : 23), label);
      }
    }
  }

  _drawItemPrompt(ctx, x, y, text) {
    ctx.fillStyle = 'rgba(255, 232, 165, 0.85)';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y);
  }

  _drawPrince(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);

    // Subtle blink when invulnerable
    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0 && p.alive) {
      ctx.globalAlpha = 0.55;
    }

    // Feather fall aura
    if (p.featherTimer > 0 && p.alive) {
      ctx.strokeStyle = 'rgba(110, 230, 255, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -32, 18, 34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Walking into exit door fade
    if (p.state === 'exit') {
      ctx.globalAlpha = Math.max(0, 1 - p.stateTimer * 1.15);
      ctx.translate(0, -p.stateTimer * 16);
      ctx.scale(1 - p.stateTimer * 0.3, 1 - p.stateTimer * 0.3);
    }

    ctx.scale(p.dir, 1);

    if (!p.alive) {
      this._drawFallenFighter(ctx, '#f2ede4', '#c92e28', '#2a1d17');
      ctx.restore();
      return;
    }

    // Articulated pose calculation
    const t = p.animTime;
    let bodyY = 0;
    let lean = 0;
    let legL = 0;
    let legR = 0;
    let armBack = 0.2;
    let armFront = -0.2;
    let swordAngle = null;

    if (p.state === 'run') {
      const cyc = t * 13.5;
      bodyY = -Math.abs(Math.sin(cyc)) * 4;
      lean = 0.16;
      legL = Math.sin(cyc) * 0.72;
      legR = -Math.sin(cyc) * 0.72;
      armBack = -Math.sin(cyc) * 0.65;
      armFront = Math.sin(cyc) * 0.65;
    } else if (p.state === 'walk') {
      const cyc = t * 7.2;
      bodyY = -Math.abs(Math.sin(cyc)) * 1.5;
      lean = 0.05;
      legL = Math.sin(cyc) * 0.32;
      legR = -Math.sin(cyc) * 0.32;
      armBack = -0.25;
      armFront = 0.35;
    } else if (p.state === 'jump' || p.state === 'fall') {
      bodyY = -3;
      lean = p.vx !== 0 ? 0.18 : 0.05;
      legL = -0.45;
      legR = 0.55;
      armBack = -0.9;
      armFront = -1.25;
    } else if (p.state === 'hang') {
      bodyY = -2;
      lean = 0;
      legL = Math.sin(t * 3) * 0.12;
      legR = -Math.sin(t * 3) * 0.12 + 0.12;
      armBack = -2.85;
      armFront = -2.95;
    } else if (p.state === 'climb') {
      bodyY = 4;
      lean = 0.35;
      legL = -0.65;
      legR = 0.3;
      armBack = -1.6;
      armFront = -1.3;
    } else if (p.state === 'crouch' || p.state === 'drink') {
      bodyY = 16;
      lean = 0.25;
      legL = -0.7;
      legR = 0.65;
      armFront = p.state === 'drink' ? -1.1 : 0.4;
      armBack = 0.3;
    } else if (p.state === 'duel') {
      const sway = Math.sin(t * 4.5) * 0.06;
      bodyY = 3;
      lean = 0.1;
      legL = -0.35;
      legR = 0.42;
      armBack = -0.75 + sway;
      armFront = -0.35 + sway;
      swordAngle = -0.28 + sway;
    } else if (p.state === 'attack') {
      bodyY = 4;
      lean = 0.28;
      legL = -0.5;
      legR = 0.6;
      armBack = -0.9;
      armFront = -0.05;
      swordAngle = 0.06;
    } else if (p.state === 'parry') {
      bodyY = 2;
      lean = -0.08;
      legL = -0.32;
      legR = 0.38;
      armBack = -0.6;
      armFront = -1.05;
      swordAngle = -1.35;
    } else if (p.state === 'hurt') {
      bodyY = 3;
      lean = -0.26;
      legL = -0.2;
      legR = 0.3;
      armBack = -0.4;
      armFront = -0.5;
      if (p.swordDrawn) swordAngle = -0.8;
    } else {
      // Idle breathing
      bodyY = Math.sin(t * 2.5) * 1.1;
      legL = -0.08;
      legR = 0.1;
      armBack = 0.12;
      armFront = -0.08;
    }

    // Ground shadow
    if (p.grounded) {
      ctx.fillStyle = 'rgba(0,0,0,0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 13, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    this._drawHumanoid(ctx, {
      bodyY,
      lean,
      legL,
      legR,
      armBack,
      armFront,
      swordAngle,
      attackSlash: p.state === 'attack',
      tunic: '#f2ede4',
      pants: '#dfd6c8',
      sash: '#cc2f28',
      skin: '#e6b187',
      hair: '#1e1612',
      turban: null,
      hasHipSword: p.hasSword && !p.swordDrawn,
    });

    ctx.restore();
  }

  _drawGuard(ctx, g) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.scale(g.dir, 1);

    const colors = g.rank === 'vizier'
      ? { tunic: '#2a2233', pants: '#1a1524', sash: '#e6b240', turban: '#5e1a24', jewel: '#ffdf6b' }
      : g.rank === 'captain'
        ? { tunic: '#7a1f24', pants: '#3b2420', sash: '#e0a43b', turban: '#d9a441', jewel: '#ff5247' }
        : { tunic: '#942925', pants: '#5c4538', sash: '#2d4b73', turban: '#e0d3bd', jewel: '#d93829' };

    if (!g.alive) {
      this._drawFallenFighter(ctx, colors.tunic, colors.sash, colors.turban);
      ctx.restore();
      return;
    }

    const t = g.animTime;
    let bodyY = Math.sin(t * 3) * 1;
    let lean = 0.08;
    let legL = -0.25;
    let legR = 0.32;
    let armBack = -0.5;
    let armFront = -0.35;
    let swordAngle = -0.3;

    if (Math.abs(g.vx) > 10 && g.state === 'duel') {
      const cyc = t * 9;
      legL = Math.sin(cyc) * 0.42;
      legR = -Math.sin(cyc) * 0.42;
    }

    if (g.state === 'windup') {
      bodyY = 1;
      lean = -0.15;
      armFront = -1.25;
      swordAngle = -1.65;
    } else if (g.state === 'attack') {
      bodyY = 4;
      lean = 0.28;
      legL = -0.45;
      legR = 0.55;
      armFront = -0.05;
      swordAngle = 0.05;
    } else if (g.state === 'parry') {
      lean = -0.1;
      armFront = -1.0;
      swordAngle = -1.35;
    } else if (g.state === 'hurt') {
      lean = -0.28;
      swordAngle = -0.9;
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 14, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    this._drawHumanoid(ctx, {
      bodyY,
      lean,
      legL,
      legR,
      armBack,
      armFront,
      swordAngle,
      attackSlash: g.state === 'attack',
      windupGlint: g.state === 'windup',
      tunic: colors.tunic,
      pants: colors.pants,
      sash: colors.sash,
      skin: '#cf956b',
      hair: '#1a120f',
      turban: colors.turban,
      jewel: colors.jewel,
      hasHipSword: false,
    });

    ctx.restore();
  }

  _drawHumanoid(ctx, cfg) {
    const hipY = -28 + cfg.bodyY;
    const shoulderY = -49 + cfg.bodyY;

    // Back leg
    this._drawLimb(ctx, -2, hipY, cfg.legL, 14, 14, cfg.pants, '#4a3121', 5.5);

    // Back arm
    this._drawLimb(ctx, -2, shoulderY, cfg.armBack, 11, 11, cfg.tunic, cfg.skin, 4.2);

    // Torso
    ctx.save();
    ctx.translate(0, hipY);
    ctx.rotate(cfg.lean);

    // Tunic / vest
    ctx.fillStyle = cfg.tunic;
    ctx.beginPath();
    ctx.roundRect(-7, -23, 14, 24, 4);
    ctx.fill();

    // Sash around waist + flowing tail
    ctx.fillStyle = cfg.sash;
    ctx.fillRect(-7.5, -5, 15, 5);
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.lineTo(-12, 7 + Math.sin(this.time * 7) * 2);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();

    // Scabbard on hip if carrying sheathed sword
    if (cfg.hasHipSword) {
      ctx.strokeStyle = '#705136';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.lineTo(-19, 10);
      ctx.stroke();
      ctx.fillStyle = '#e6b84c';
      ctx.fillRect(-4, -5, 4, 4);
    }

    // Head
    ctx.fillStyle = cfg.skin;
    ctx.beginPath();
    ctx.arc(1, -30, 6.5, 0, Math.PI * 2);
    ctx.fill();

    if (cfg.turban) {
      // Guard turban
      ctx.fillStyle = cfg.turban;
      ctx.beginPath();
      ctx.ellipse(0, -34, 8.2, 5.4, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cfg.jewel || '#ffd873';
      ctx.fillRect(3, -36, 3, 3);
      // Mustache
      ctx.fillStyle = '#1c120d';
      ctx.fillRect(3, -28, 4.5, 1.8);
    } else {
      // Prince hair
      ctx.fillStyle = cfg.hair;
      ctx.beginPath();
      ctx.arc(-0.5, -31.5, 6.7, Math.PI * 0.75, Math.PI * 2.05);
      ctx.fill();
      ctx.fillRect(-6.5, -32, 5, 7);
    }

    // Eye
    ctx.fillStyle = '#18100c';
    ctx.fillRect(4, -31.5, 1.8, 1.8);

    ctx.restore();

    // Front leg
    this._drawLimb(ctx, 2, hipY, cfg.legR, 14, 14, cfg.pants, '#3d271a', 5.5);

    // Front arm + Sword
    const hand = this._drawLimb(ctx, 3, shoulderY, cfg.armFront, 11, 11, cfg.tunic, cfg.skin, 4.4);

    if (cfg.swordAngle !== null && cfg.swordAngle !== undefined) {
      ctx.save();
      ctx.translate(hand.x, hand.y);
      ctx.rotate(cfg.swordAngle);

      // Guard hilt
      ctx.fillStyle = '#e5b242';
      ctx.fillRect(-2, -5, 4, 10);

      // Curved Scimitar blade
      ctx.strokeStyle = '#eef5ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.quadraticCurveTo(18, -1, 34, -7);
      ctx.stroke();

      // Attack slash motion trail
      if (cfg.attackSlash) {
        ctx.strokeStyle = 'rgba(255, 240, 175, 0.55)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(8, 0, 28, -0.9, 0.25);
        ctx.stroke();
      }

      // Telegraphed glint when Guard is winding up an attack (clear parry cue!)
      if (cfg.windupGlint) {
        ctx.fillStyle = '#fff5b8';
        ctx.beginPath();
        ctx.arc(28, -6, 5 + Math.sin(this.time * 40) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawLimb(ctx, x, y, angle, len1, len2, col1, col2, width) {
    const x1 = x + Math.sin(angle) * len1;
    const y1 = y + Math.cos(angle) * len1;
    const kneeBend = angle > 0 ? angle * 0.65 : angle * 1.15;
    const x2 = x1 + Math.sin(kneeBend) * len2;
    const y2 = y1 + Math.cos(kneeBend) * len2;

    ctx.lineCap = 'round';
    ctx.strokeStyle = col1;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    ctx.strokeStyle = col2;
    ctx.lineWidth = width * 0.84;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    return { x: x2, y: y2 };
  }

  _drawFallenFighter(ctx, tunic, sash, headCol) {
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = tunic;
    ctx.fillRect(-16, -9, 26, 8);
    ctx.fillStyle = sash;
    ctx.fillRect(-5, -9, 6, 8);
    ctx.fillStyle = headCol;
    ctx.beginPath();
    ctx.arc(15, -6, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawParticles(ctx, world) {
    for (const pt of world.particles) {
      if (pt.rx !== world.curRx || pt.ry !== world.curRy) continue;
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  _drawHUD(ctx, world, remainingSeconds) {
    const y0 = VIEW_H;
    // Classic dark black/brown PoP bottom status strip
    ctx.fillStyle = '#0c0806';
    ctx.fillRect(0, y0, CANVAS_W, HUD_H);
    ctx.fillStyle = '#75522d';
    ctx.fillRect(0, y0, CANVAS_W, 2);

    // Prince HP diamonds (Left)
    const p = world.prince;
    for (let i = 0; i < p.maxHp; i++) {
      const hx = 18 + i * 16;
      const hy = y0 + 24;
      const filled = i < p.hp;
      this._drawDiamondPip(ctx, hx, hy, filled ? '#e33229' : '#2e1c18', filled ? '#ff9680' : '#573a32');
    }

    // Sword indicator badge next to HP
    if (p.hasSword) {
      const sx = 24 + p.maxHp * 16;
      ctx.fillStyle = '#f0c060';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('⚔', sx, y0 + 28);
    }

    // Center: Message or Hourglass + Room Name
    const mins = Math.floor(Math.max(0, remainingSeconds) / 60);
    const secs = Math.floor(Math.max(0, remainingSeconds) % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    const room = world.getRoom(world.curRx, world.curRy);

    ctx.textAlign = 'center';
    if (world.messageTimer > 0 && world.message) {
      ctx.fillStyle = '#ffe299';
      ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
      ctx.fillText(world.message, CANVAS_W * 0.5, y0 + 21);
      ctx.fillStyle = '#9c8369';
      ctx.font = '10px monospace';
      ctx.fillText(`⏳ ${timeStr}   ·   ${room ? room.name : ''}`, CANVAS_W * 0.5, y0 + 37);
    } else {
      ctx.fillStyle = '#f0c060';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`⏳ ${timeStr} RESTANTS`, CANVAS_W * 0.5, y0 + 21);
      ctx.fillStyle = '#a89075';
      ctx.font = '10px "Trebuchet MS", sans-serif';
      ctx.fillText(room ? `${world.def.name} — ${room.name}` : world.def.name, CANVAS_W * 0.5, y0 + 37);
    }

    // Right: Active Guard HP pips (just like 1989 PoP!)
    const activeGuard = p.getActiveGuard(world);
    if (activeGuard) {
      for (let i = 0; i < activeGuard.maxHp; i++) {
        const gx = CANVAS_W - 18 - i * 16;
        const gy = y0 + 24;
        const filled = i < activeGuard.hp;
        this._drawDiamondPip(ctx, gx, gy, filled ? '#d98f29' : '#2e2218', filled ? '#ffe394' : '#574432');
      }
      ctx.fillStyle = '#d9a441';
      ctx.font = '9px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(activeGuard.name.toUpperCase(), CANVAS_W - 12, y0 + 11);
    } else if (p.featherTimer > 0) {
      ctx.fillStyle = '#73e2ff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`PLOMA ${Math.ceil(p.featherTimer)}s`, CANVAS_W - 14, y0 + 28);
    }
  }

  _drawDiamondPip(ctx, x, y, fill, stroke) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x + 6, y);
    ctx.lineTo(x, y + 6);
    ctx.lineTo(x - 6, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
