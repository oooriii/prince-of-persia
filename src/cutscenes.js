import { CANVAS_W, CANVAS_H, TOTAL_GAME_SECONDS } from './constants.js';
import { sound } from './audio.js';

// Animated 1989 Prince of Persia style cutscenes:
// - Intro sequence (3 beats: Palace at dusk, Vizier & Hourglass threat, Prince cast into dungeon)
// - Inter-level interludes (Princess watching hourglass, Fat Guard silhouette, Vizier plotting, climbing stairs)
// - Final Victory reunion scene

export const CUTSCENES = {
  intro: {
    duration: 12.6,
    tense: false,
    beats: [
      {
        end: 4.2,
        scene: 'palace_night',
        title: 'PÈRSIA, PALAU DEL SULTÀ',
        lines: [
          'Mentre el Sultà combat en terres llunyanes,',
          'el Gran Visir Jaffar conspira per usurpar el tron.',
        ],
      },
      {
        end: 8.6,
        scene: 'vizier_hourglass',
        title: 'LA CAMBRA DE LA PRINCESA',
        lines: [
          '«Casa\'t amb mi... o moriràs quan caigui l\'últim gra de sorra!»',
          'El Visir gira el Rellotge Màgic: només queden 60 minuts.',
        ],
      },
      {
        end: 12.6,
        scene: 'dungeon_drop',
        title: 'LES MASMORRES PROFUNDES',
        lines: [
          'Els guàrdies et llencen desarmat als calabossos més foscos.',
          'Recupera la teva espasa, escapa i salva la Princesa!',
        ],
      },
    ],
  },

  interlude_1: {
    duration: 5.2,
    tense: false,
    beats: [
      {
        end: 5.2,
        scene: 'princess_hourglass',
        title: 'HAS ESCAPAT DE LES MASMORRES',
        lines: [
          'A dalt del palau, la Princesa mira el rellotge amb esperança...',
          'Però les Galeries de les Fulles t\'esperen al següent pis.',
        ],
      },
    ],
  },

  interlude_2: {
    duration: 5.2,
    tense: true,
    beats: [
      {
        end: 5.2,
        scene: 'stairs_ascent',
        title: 'CAP A LES CATACUMBES',
        lines: [
          'El Visir ha despertat els antics guàrdies d\'ossos.',
          'Només un espadatxí atent als seus cops alts i baixos sobreviurà.',
        ],
      },
    ],
  },

  interlude_3: {
    duration: 5.2,
    tense: false,
    beats: [
      {
        end: 5.2,
        scene: 'princess_hourglass',
        title: 'LA SORRA CONTINUA CAIGUENT...',
        lines: [
          'Has travessat les catacumbes i t\'acostes a l\'ala reial.',
          'Els guàrdies veterans ja t\'esperen al Pont dels Miralls.',
        ],
      },
    ],
  },

  interlude_4: {
    duration: 5.8,
    tense: true,
    beats: [
      {
        end: 5.8,
        scene: 'fat_guard_shadow',
        title: "L'OMBRA I EL GUÀRDIA GRAS",
        lines: [
          "El teu Doble ha fugit cap a la fortalesa... i el mític Guàrdia Gras t'espera.",
          'Els seus cops pesats trenquen la guàrdia: fes parades perfectes (Espai)!',
        ],
      },
    ],
  },

  interlude_5: {
    duration: 5.8,
    tense: true,
    beats: [
      {
        end: 5.8,
        scene: 'vizier_lightning',
        title: 'LA TORRE DEL VISIR',
        lines: [
          "A dalt de la torre t'esperen el teu Doble i el Gran Visir.",
          "Recorda: no pots matar la teva pròpia ombra amb l'espasa...",
        ],
      },
    ],
  },

  victory: {
    duration: 7.0,
    tense: false,
    beats: [
      {
        end: 7.0,
        scene: 'reunion',
        title: 'LA PRINCESA ÉS LLIURE!',
        lines: [
          'El tirà ha caigut i el Rellotge de Sorra s\'ha aturat per sempre.',
          'El Príncep i la Princesa es retroben sota el cel estrellat de Pèrsia!',
        ],
      },
    ],
  },
};

export class CutscenePlayer {
  constructor() {
    this.active = false;
    this.def = null;
    this.time = 0;
    this.onComplete = null;
  }

  play(key, onComplete) {
    const def = CUTSCENES[key];
    if (!def) {
      if (onComplete) onComplete();
      return;
    }
    this.active = true;
    this.def = def;
    this.time = 0;
    this.onComplete = onComplete;

    if (key === 'intro') sound.introTheme();
    else if (key === 'victory') sound.victoryTheme();
    else sound.interludeTheme(def.tense);
  }

  skip() {
    if (!this.active) return;
    const cb = this.onComplete;
    this.active = false;
    this.def = null;
    this.onComplete = null;
    if (cb) cb();
  }

  update(dt) {
    if (!this.active || !this.def) return;
    this.time += dt;
    if (this.time >= this.def.duration) {
      this.skip();
    }
  }

  render(ctx, remainingSeconds) {
    if (!this.active || !this.def) return;
    const t = this.time;
    const beat = this.def.beats.find((b) => t <= b.end) || this.def.beats[this.def.beats.length - 1];
    const beatStart = this.def.beats.indexOf(beat) === 0 ? 0 : this.def.beats[this.def.beats.indexOf(beat) - 1].end;
    const localT = t - beatStart;
    const beatDur = beat.end - beatStart;

    ctx.save();
    ctx.fillStyle = '#090608';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Render theatrical Persian backdrop by scene type
    if (beat.scene === 'palace_night') {
      this._drawPalaceNight(ctx, localT);
    } else if (beat.scene === 'vizier_hourglass') {
      this._drawChamberScene(ctx, localT, remainingSeconds, true);
    } else if (beat.scene === 'princess_hourglass') {
      this._drawChamberScene(ctx, localT, remainingSeconds, false);
    } else if (beat.scene === 'dungeon_drop') {
      this._drawDungeonDrop(ctx, localT);
    } else if (beat.scene === 'stairs_ascent') {
      this._drawStairsAscent(ctx, localT);
    } else if (beat.scene === 'fat_guard_shadow') {
      this._drawFatGuardScene(ctx, localT);
    } else if (beat.scene === 'vizier_lightning') {
      this._drawVizierTower(ctx, localT);
    } else if (beat.scene === 'reunion') {
      this._drawReunion(ctx, localT);
    }

    // Cinematic letterbox bars & caption box
    ctx.fillStyle = 'rgba(8, 5, 4, 0.88)';
    ctx.fillRect(0, 0, CANVAS_W, 38);
    ctx.fillRect(0, CANVAS_H - 92, CANVAS_W, 92);

    ctx.fillStyle = '#8c6633';
    ctx.fillRect(0, 38, CANVAS_W, 2);
    ctx.fillRect(0, CANVAS_H - 92, CANVAS_W, 2);

    // Beat title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe299';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(beat.title, CANVAS_W * 0.5, 24);

    // Narration lines
    ctx.fillStyle = '#f3e6d3';
    ctx.font = '14px "Trebuchet MS", sans-serif';
    beat.lines.forEach((line, idx) => {
      ctx.fillText(line, CANVAS_W * 0.5, CANVAS_H - 60 + idx * 21);
    });

    // Skip prompt
    ctx.fillStyle = 'rgba(210, 180, 130, 0.72)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('PREM ESPAI O ENTER PER CONTINUAR ▶', CANVAS_W - 14, CANVAS_H - 12);

    // Smooth fade-in/fade-out per beat
    let fade = 0;
    if (localT < 0.4) fade = 1 - localT / 0.4;
    else if (beatDur - localT < 0.35) fade = 1 - (beatDur - localT) / 0.35;
    if (fade > 0) {
      ctx.fillStyle = `rgba(6, 4, 3, ${Math.min(1, fade)})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    ctx.restore();
  }

  _drawStars(ctx, t) {
    for (let i = 0; i < 42; i++) {
      const sx = (i * 97 + 23) % CANVAS_W;
      const sy = 42 + ((i * 53 + 11) % 140);
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
      ctx.fillStyle = `rgba(255, 240, 200, ${twinkle * 0.8})`;
      ctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1.5, i % 4 === 0 ? 2 : 1.5);
    }
  }

  _drawPalaceNight(ctx, t) {
    const grad = ctx.createLinearGradient(0, 38, 0, 292);
    grad.addColorStop(0, '#13102b');
    grad.addColorStop(0.55, '#3b2042');
    grad.addColorStop(1, '#7a3b2e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 38, CANVAS_W, 254);
    this._drawStars(ctx, t);

    // Crescent Moon
    ctx.fillStyle = '#ffe5a3';
    ctx.beginPath();
    ctx.arc(510, 102, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1433';
    ctx.beginPath();
    ctx.arc(520, 96, 23, 0, Math.PI * 2);
    ctx.fill();

    // Distant Persian Palace Silhouette (onion domes & minarets)
    ctx.fillStyle = '#160d18';
    ctx.fillRect(0, 240, CANVAS_W, 60);
    // Central grand dome
    ctx.beginPath();
    ctx.arc(320, 198, 56, Math.PI, 0);
    ctx.lineTo(376, 250);
    ctx.lineTo(264, 250);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(318, 122, 4, 24);
    // Side domes
    for (const dx of [190, 450]) {
      ctx.beginPath();
      ctx.arc(dx, 214, 34, Math.PI, 0);
      ctx.lineTo(dx + 34, 250);
      ctx.lineTo(dx - 34, 250);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(dx - 1.5, 166, 3, 18);
    }
    // Tall minarets
    for (const mx of [110, 530]) {
      ctx.fillRect(mx - 10, 130, 20, 120);
      ctx.beginPath();
      ctx.moveTo(mx - 12, 130);
      ctx.lineTo(mx, 104);
      ctx.lineTo(mx + 12, 130);
      ctx.closePath();
      ctx.fill();
    }
    // Glowing palace windows (flickering gently)
    const glow = 0.75 + Math.sin(t * 5) * 0.2;
    ctx.fillStyle = `rgba(255, 200, 95, ${glow})`;
    for (const wx of [290, 320, 350, 190, 450]) {
      ctx.fillRect(wx - 4, 215, 8, 14);
    }
  }

  _drawChamberScene(ctx, t, remainingSeconds, withVizier) {
    // Royal Palace Chamber interior
    const bg = ctx.createLinearGradient(0, 38, 0, 292);
    bg.addColorStop(0, '#2a1829');
    bg.addColorStop(1, '#180d14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 38, CANVAS_W, 254);

    // Big moonlit Persian arched window in center
    ctx.fillStyle = '#181433';
    ctx.beginPath();
    ctx.moveTo(240, 240);
    ctx.lineTo(240, 130);
    ctx.quadraticCurveTo(240, 74, 320, 62);
    ctx.quadraticCurveTo(400, 74, 400, 130);
    ctx.lineTo(400, 240);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9c7240';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Moon in window
    ctx.fillStyle = '#ffe5a3';
    ctx.beginPath();
    ctx.arc(348, 114, 18, 0, Math.PI * 2);
    ctx.fill();

    // Marble carpet floor
    ctx.fillStyle = '#47252d';
    ctx.fillRect(0, 242, CANVAS_W, 50);
    ctx.fillStyle = '#9c363e';
    ctx.fillRect(90, 248, 460, 16);

    // Ornate Hourglass on pedestal (center-right)
    const sandFrac = Math.max(0.05, Math.min(1, remainingSeconds / TOTAL_GAME_SECONDS));
    this._drawHourglass(ctx, 430, 216, sandFrac, t);

    // Princess silhouette/figure pacing gently on left-center
    const px = 225 + Math.sin(t * 1.1) * (withVizier ? 4 : 18);
    this._drawPrincess(ctx, px, 246, t);

    // Grand Vizier entering from right during Intro
    if (withVizier) {
      const vx = Math.max(338, 520 - t * 65);
      this._drawVizierFigure(ctx, vx, 246, t, true);
    }
  }

  _drawHourglass(ctx, x, y, topFrac, t) {
    // Gold pedestal
    ctx.fillStyle = '#8c6633';
    ctx.fillRect(x - 22, y + 22, 44, 10);
    ctx.fillStyle = '#d4a346';
    ctx.fillRect(x - 18, y - 34, 36, 5);
    ctx.fillRect(x - 18, y + 18, 36, 5);
    ctx.fillRect(x - 15, y - 30, 3, 48);
    ctx.fillRect(x + 12, y - 30, 3, 48);

    // Glass bulbs
    ctx.strokeStyle = 'rgba(215, 235, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 28);
    ctx.lineTo(x + 12, y - 28);
    ctx.lineTo(x + 2, y - 5);
    ctx.lineTo(x + 12, y + 17);
    ctx.lineTo(x - 12, y + 17);
    ctx.lineTo(x - 2, y - 5);
    ctx.closePath();
    ctx.stroke();

    // Top golden sand
    const th = 19 * topFrac;
    ctx.fillStyle = '#f5c558';
    ctx.beginPath();
    ctx.moveTo(x - 10 * topFrac, y - 6 - th);
    ctx.lineTo(x + 10 * topFrac, y - 6 - th);
    ctx.lineTo(x, y - 6);
    ctx.closePath();
    ctx.fill();

    // Bottom accumulated sand
    const botFrac = 1 - topFrac * 0.85;
    const bh = 18 * botFrac;
    ctx.beginPath();
    ctx.moveTo(x - 11, y + 16);
    ctx.lineTo(x + 11, y + 16);
    ctx.lineTo(x, y + 16 - bh);
    ctx.closePath();
    ctx.fill();

    // Falling sand trickle!
    ctx.fillStyle = '#ffe599';
    ctx.fillRect(x - 0.8, y - 5, 1.6, 20);
    const grainY = y - 4 + ((t * 50) % 18);
    ctx.fillRect(x - 1.5, grainY, 3, 2);
  }

  _drawPrincess(ctx, x, y, t) {
    // Flowing magenta/gold royal dress
    ctx.fillStyle = '#a82a54';
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x - 7, y - 40);
    ctx.lineTo(x + 7, y - 40);
    ctx.lineTo(x + 13, y);
    ctx.closePath();
    ctx.fill();
    // Gold sash & veil
    ctx.fillStyle = '#f0c060';
    ctx.fillRect(x - 7, y - 28, 14, 4);
    ctx.fillStyle = 'rgba(255, 224, 175, 0.55)';
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 50);
    ctx.quadraticCurveTo(x - 20, y - 34 + Math.sin(t * 3) * 3, x - 16, y - 12);
    ctx.lineTo(x - 6, y - 22);
    ctx.closePath();
    ctx.fill();
    // Head & crown
    ctx.fillStyle = '#ebba91';
    ctx.beginPath();
    ctx.arc(x, y - 47, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c120d';
    ctx.beginPath();
    ctx.arc(x - 1, y - 48, 6.8, Math.PI * 0.7, Math.PI * 2.1);
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.fillRect(x - 4, y - 56, 8, 3);
  }

  _drawVizierFigure(ctx, x, y, t, raisingHand) {
    // Tall dark purple & gold cloak
    ctx.fillStyle = '#251733';
    ctx.beginPath();
    ctx.moveTo(x - 16, y);
    ctx.lineTo(x - 10, y - 52);
    ctx.lineTo(x + 10, y - 52);
    ctx.lineTo(x + 18, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e0a93b';
    ctx.fillRect(x - 9, y - 32, 18, 4);
    // Head & tall crimson turban
    ctx.fillStyle = '#d19870';
    ctx.beginPath();
    ctx.arc(x, y - 58, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b1926';
    ctx.beginPath();
    ctx.ellipse(x, y - 64, 9, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffdf6b';
    ctx.fillRect(x - 2, y - 67, 4, 4);
    // Conjuring staff/hand glow
    if (raisingHand) {
      const pulse = 10 + Math.sin(t * 10) * 4;
      const g = ctx.createRadialGradient(x - 18, y - 48, 2, x - 18, y - 48, pulse * 2);
      g.addColorStop(0, 'rgba(255, 224, 110, 0.85)');
      g.addColorStop(1, 'rgba(255, 110, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x - 18, y - 48, pulse * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawDungeonDrop(ctx, t) {
    ctx.fillStyle = '#140d09';
    ctx.fillRect(0, 38, CANVAS_W, 254);

    // Stone dungeon walls & overhead open trapdoor
    ctx.fillStyle = '#3b281c';
    ctx.fillRect(0, 38, 220, 254);
    ctx.fillRect(420, 38, 220, 254);
    ctx.fillStyle = '#5e402c';
    ctx.fillRect(0, 246, CANVAS_W, 46);

    // Light shaft from trapdoor above
    const beam = ctx.createLinearGradient(320, 38, 320, 246);
    beam.addColorStop(0, 'rgba(255, 200, 120, 0.35)');
    beam.addColorStop(1, 'rgba(255, 200, 120, 0.02)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(275, 38);
    ctx.lineTo(365, 38);
    ctx.lineTo(405, 246);
    ctx.lineTo(235, 246);
    ctx.closePath();
    ctx.fill();

    // Prince dropping in and rising to feet
    const py = Math.min(246, 75 + t * 240);
    ctx.fillStyle = '#f2ede4';
    ctx.fillRect(313, py - 38, 14, 24);
    ctx.fillStyle = '#cc2f28';
    ctx.fillRect(312, py - 20, 16, 4);
    ctx.fillStyle = '#dfd6c8';
    ctx.fillRect(314, py - 15, 5, 15);
    ctx.fillRect(321, py - 15, 5, 15);
    ctx.fillStyle = '#e6b187';
    ctx.beginPath();
    ctx.arc(320, py - 44, 6, 0, Math.PI * 2);
    ctx.fill();

    // Heavy iron trapdoor slamming shut above after 1.3s
    const shut = Math.min(1, Math.max(0, (t - 1.1) * 2.5));
    ctx.fillStyle = '#5c6670';
    ctx.fillRect(272, 38, 96 * shut, 10);
  }

  _drawStairsAscent(ctx, t) {
    ctx.fillStyle = '#141724';
    ctx.fillRect(0, 38, CANVAS_W, 254);

    // Ascending torchlit stone staircase
    for (let s = 0; s < 8; s++) {
      const sx = 120 + s * 52;
      const sy = 258 - s * 22;
      ctx.fillStyle = '#4c435e';
      ctx.fillRect(sx, sy, 68, 260 - sy);
      ctx.fillStyle = '#8b7ea8';
      ctx.fillRect(sx, sy, 68, 4);
    }

    // Prince running up the steps!
    const progress = Math.min(1, t / 4.4);
    const px = 140 + progress * 350;
    const py = 254 - progress * 150 - Math.abs(Math.sin(t * 12)) * 6;
    ctx.fillStyle = '#f2ede4';
    ctx.fillRect(px - 6, py - 34, 12, 22);
    ctx.fillStyle = '#cc2f28';
    ctx.fillRect(px - 7, py - 18, 14, 4);
    ctx.fillStyle = '#e6b187';
    ctx.beginPath();
    ctx.arc(px + 1, py - 40, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawFatGuardScene(ctx, t) {
    const bg = ctx.createLinearGradient(0, 38, 0, 292);
    bg.addColorStop(0, '#290e10');
    bg.addColorStop(1, '#120708');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 38, CANVAS_W, 254);

    // Fiery backlit arch
    const glow = ctx.createRadialGradient(320, 170, 12, 320, 170, 150);
    glow.addColorStop(0, 'rgba(255, 110, 40, 0.55)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(320, 170, 150, 0, Math.PI * 2);
    ctx.fill();

    // Stone floor
    ctx.fillStyle = '#522c24';
    ctx.fillRect(0, 246, CANVAS_W, 46);

    // Imposing silhouette of the Fat Guard sharpening/raising his heavy broadsword!
    const bob = Math.sin(t * 3) * 2;
    ctx.fillStyle = '#1c0c0d';
    // Wide belly & shoulders
    ctx.beginPath();
    ctx.ellipse(320, 198 + bob, 34, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs
    ctx.fillRect(298, 224, 16, 24);
    ctx.fillRect(326, 224, 16, 24);
    // Turban head
    ctx.beginPath();
    ctx.arc(320, 150 + bob, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff6a3d';
    ctx.fillRect(317, 138 + bob, 6, 5);
    // Gleaming curved broadsword raised high
    ctx.strokeStyle = '#ffe5a3';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(352, 186 + bob);
    ctx.quadraticCurveTo(388, 148, 378, 102 + Math.sin(t * 4) * 5);
    ctx.stroke();
  }

  _drawVizierTower(ctx, t) {
    const flash = Math.sin(t * 7.5) > 0.92 ? 0.55 : 0;
    ctx.fillStyle = flash > 0 ? '#5c4b75' : '#160d24';
    ctx.fillRect(0, 38, CANVAS_W, 254);
    this._drawStars(ctx, t);

    // Lightning bolt
    if (flash > 0) {
      ctx.strokeStyle = '#fff5cc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(470, 38);
      ctx.lineTo(445, 110);
      ctx.lineTo(468, 128);
      ctx.lineTo(432, 220);
      ctx.stroke();
    }

    ctx.fillStyle = '#2d1c33';
    ctx.fillRect(0, 246, CANVAS_W, 46);
    this._drawVizierFigure(ctx, 320, 246, t, true);
  }

  _drawReunion(ctx, t) {
    this._drawPalaceNight(ctx, t);
    // Balcony terrace
    ctx.fillStyle = '#4f3528';
    ctx.fillRect(0, 240, CANVAS_W, 56);
    ctx.fillStyle = '#b58453';
    ctx.fillRect(0, 240, CANVAS_W, 5);

    // Prince & Princess meeting in the center
    const dist = Math.max(18, 95 - t * 32);
    const px = 320 - dist;
    const prx = 320 + dist;

    // Prince
    ctx.fillStyle = '#f2ede4';
    ctx.fillRect(px - 7, 200, 14, 24);
    ctx.fillStyle = '#cc2f28';
    ctx.fillRect(px - 8, 218, 16, 4);
    ctx.fillStyle = '#dfd6c8';
    ctx.fillRect(px - 6, 224, 5, 16);
    ctx.fillRect(px + 1, 224, 5, 16);
    ctx.fillStyle = '#e6b187';
    ctx.beginPath();
    ctx.arc(px, 193, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Princess
    this._drawPrincess(ctx, prx, 240, t);

    // Golden celebration sparkles
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + t * 0.9;
      const rad = 28 + ((t * 36 + i * 11) % 64);
      ctx.fillStyle = 'rgba(255, 228, 140, 0.75)';
      ctx.fillRect(320 + Math.cos(ang) * rad, 190 + Math.sin(ang) * rad * 0.6, 2.5, 2.5);
    }
  }
}
