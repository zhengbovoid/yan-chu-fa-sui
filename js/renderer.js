// 《言出法随》 High-DPI Ink-Wash & Movable-Type Seal Canvas Renderer

(function (root) {
  'use strict';

  const E = root.YCFS;

  const PALETTE = {
    paper: '#F4EDE0',
    paperDark: '#EAE0CE',
    gridLine: 'rgba(105, 84, 58, 0.13)',
    gridDiag: 'rgba(105, 84, 58, 0.045)',
    ink: '#24201C',
    inkLight: '#5C5349',
    sealRed: '#B83B2A',
    sealRedBright: '#D04432',
    sealRedSoft: 'rgba(184, 59, 42, 0.16)',
    sealMutedBg: '#E6D6CE',
    sealMutedFg: '#9D6B62',
    woodActive: '#2A2521',
    woodInactive: '#7B7064',
    jadeBg: '#DFDDD0',
    jadeActive: '#D5DEC9',
    jadeFg: '#2F3D2C',
    gold: '#C8922A',
    water: '#3E6B84',
    waterLight: '#6A97AF',
    ice: '#9CC7D4',
    iceLight: '#D8EEF4',
    door: '#7A4B2A',
    doorDark: '#523018',
    bamboo: '#4F7752',
    bambooLight: '#769E76'
  };

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.tileSize = 56;
      this.padX = 16;
      this.padY = 16;
      this.dpr = window.devicePixelRatio || 1;
      this.animStart = 0;
      this.animDuration = 115; // ms for tile slide
      this.particles = [];
      this.rafId = null;
      this.state = null;
    }

    setState(state, triggerAnim = false) {
      this.state = state;
      if (triggerAnim) {
        this.animStart = performance.now();
        this.spawnEventParticles(state);
      }
      this.resize();
    }

    spawnEventParticles(state) {
      if (!state || !state.lastEvents) return;
      const ev = state.lastEvents;
      if (ev.includes('rule') || ev.includes('transform') || ev.includes('win')) {
        const count = ev.includes('win') ? 36 : 14;
        const cx = this.padX + (state.width * this.tileSize) / 2;
        const cy = this.padY + (state.height * this.tileSize) / 2;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
          const speed = (ev.includes('win') ? 1.8 : 1.0) + Math.random() * 2.2;
          this.particles.push({
            x: cx + (Math.random() - 0.5) * this.tileSize * 2,
            y: cy + (Math.random() - 0.5) * this.tileSize * 1.5,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - (ev.includes('win') ? 1.2 : 0.4),
            life: 1,
            decay: 0.018 + Math.random() * 0.015,
            size: 2.5 + Math.random() * 3.5,
            color: Math.random() > 0.4 ? PALETTE.sealRed : PALETTE.gold
          });
        }
      }
    }

    resize() {
      if (!this.state) return;
      const container = this.canvas.parentElement;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const maxW = Math.max(260, rect.width - 8);
      const maxH = Math.max(200, rect.height - 8);

      const cols = this.state.width;
      const rows = this.state.height;
      const margin = 12;

      const ts = Math.floor(Math.min((maxW - margin * 2) / cols, (maxH - margin * 2) / rows));
      this.tileSize = Math.max(28, Math.min(72, ts));

      const boardW = cols * this.tileSize + margin * 2;
      const boardH = rows * this.tileSize + margin * 2;
      this.padX = margin;
      this.padY = margin;

      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      this.canvas.width = Math.round(boardW * this.dpr);
      this.canvas.height = Math.round(boardH * this.dpr);
      this.canvas.style.width = `${boardW}px`;
      this.canvas.style.height = `${boardH}px`;
    }

    start() {
      if (this.rafId) return;
      const loop = (now) => {
        this.draw(now);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    stop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    draw(now) {
      const state = this.state;
      if (!state) return;
      const ctx = this.ctx;
      const ts = this.tileSize;
      const px = this.padX;
      const py = this.padY;
      const w = state.width * ts;
      const h = state.height * ts;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // 1. Xuan paper background
      ctx.fillStyle = PALETTE.paper;
      ctx.fillRect(0, 0, w + px * 2, h + py * 2);

      // Outer ink border frame
      ctx.strokeStyle = 'rgba(42, 37, 33, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px - 4, py - 4, w + 8, h + 8);
      ctx.strokeStyle = 'rgba(42, 37, 33, 0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py, w, h);

      // 2. Subtle calligraphy grid (米字格 feel)
      ctx.strokeStyle = PALETTE.gridLine;
      ctx.lineWidth = 1;
      for (let x = 1; x < state.width; x++) {
        ctx.beginPath();
        ctx.moveTo(px + x * ts + 0.5, py);
        ctx.lineTo(px + x * ts + 0.5, py + h);
        ctx.stroke();
      }
      for (let y = 1; y < state.height; y++) {
        ctx.beginPath();
        ctx.moveTo(px, py + y * ts + 0.5);
        ctx.lineTo(px + w, py + y * ts + 0.5);
        ctx.stroke();
      }

      // Animation progress (easeOutCubic)
      const rawT = this.animStart ? Math.min(1, (now - this.animStart) / this.animDuration) : 1;
      const t = 1 - Math.pow(1 - rawT, 3);

      // Build wall lookup for auto-tiling
      const wallSet = new Set();
      for (const e of state.entities) {
        if (!e.isText && e.kind === 'wall') {
          wallSet.add(`${e.x},${e.y}`);
        }
      }

      // Helper to compute interpolated pixel position
      const getPos = (e) => {
        const ix = e.prevX + (e.x - e.prevX) * t;
        const iy = e.prevY + (e.y - e.prevY) * t;
        return { x: px + ix * ts, y: py + iy * ts };
      };

      // 3. Draw active rule vermilion connector aura behind active text triplets
      const idMap = new Map();
      for (const e of state.entities) idMap.set(e.id, e);

      for (const pair of state.rules.activePairs) {
        const e0 = idMap.get(pair.ids[0]);
        const e2 = idMap.get(pair.ids[2]);
        if (!e0 || !e2) continue;
        const p0 = getPos(e0);
        const p2 = getPos(e2);
        const x1 = Math.min(p0.x, p2.x) + 3;
        const y1 = Math.min(p0.y, p2.y) + 3;
        const x2 = Math.max(p0.x, p2.x) + ts - 3;
        const y2 = Math.max(p0.y, p2.y) + ts - 3;

        ctx.save();
        ctx.fillStyle = PALETTE.sealRedSoft;
        this.roundRect(ctx, x1, y1, x2 - x1, y2 - y1, 7);
        ctx.fill();
        ctx.strokeStyle = 'rgba(184, 59, 42, 0.35)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();
      }

      // 4. Sort entities for draw layering:
      //    ground terrain (water/fire/ice/bamboo/thorn) -> walls/doors -> rocks/keys/flags -> person -> text -> floating on top
      const layerOrder = (e) => {
        let base = 10;
        if (e.isText) base = 50;
        else if (e.kind === 'water' || e.kind === 'fire' || e.kind === 'ice' || e.kind === 'thorn' || e.kind === 'bamboo') base = 10;
        else if (e.kind === 'wall' || e.kind === 'door') base = 20;
        else if (e.kind === 'rock' || e.kind === 'key' || e.kind === 'flag') base = 30;
        else if (e.kind === 'person') base = 40;
        if (E.hasProp(state.rules, e, 'you')) base += 5;
        if (E.isFloating(state.rules, e)) base += 100;
        return base;
      };

      const sorted = [...state.entities].sort((a, b) => layerOrder(a) - layerOrder(b));

      for (const e of sorted) {
        const pos = getPos(e);
        const floating = E.isFloating(state.rules, e);
        const bob = floating ? Math.sin(now / 320 + e.id) * (ts * 0.065) - ts * 0.09 : 0;

        if (floating) {
          // Draw ground shadow for floating objects
          ctx.save();
          ctx.fillStyle = 'rgba(36, 32, 28, 0.16)';
          ctx.beginPath();
          ctx.ellipse(pos.x + ts / 2, pos.y + ts * 0.84, ts * 0.28, ts * 0.09, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(pos.x, pos.y + bob);

        if (e.isText) {
          const isActive = state.rules.activeTextIds.has(e.id);
          const isYou = E.hasProp(state.rules, e, 'you');
          this.drawTextTile(ctx, e.kind, ts, isActive, isYou, now);
        } else {
          const isYou = E.hasProp(state.rules, e, 'you');
          const isWin = E.hasProp(state.rules, e, 'win');
          this.drawObject(ctx, e, ts, wallSet, isYou, isWin, now);
        }

        ctx.restore();
      }

      // 5. Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.life -= p.decay;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }

    drawTextTile(ctx, kind, ts, isActive, isYou, now) {
      const m = Math.max(3, ts * 0.08);
      const size = ts - m * 2;
      const glyph = E.GLYPHS[kind] || '?';

      const isVerb = kind === 'is';
      const isProp = E.PROPS.includes(kind);

      let bg, fg, border;
      if (isProp) {
        // Vermilion seal stamp!
        bg = isActive ? PALETTE.sealRed : PALETTE.sealMutedBg;
        fg = isActive ? '#FAF4E8' : PALETTE.sealMutedFg;
        border = isActive ? 'rgba(255, 240, 220, 0.45)' : 'rgba(157, 107, 98, 0.35)';
      } else if (isVerb) {
        bg = isActive ? PALETTE.jadeActive : PALETTE.jadeBg;
        fg = isActive ? PALETTE.jadeFg : '#7C8274';
        border = isActive ? 'rgba(47, 61, 44, 0.35)' : 'rgba(124, 130, 116, 0.25)';
      } else {
        // Movable-type woodblock noun
        bg = isActive ? PALETTE.woodActive : PALETTE.woodInactive;
        fg = isActive ? '#F7F1E3' : '#DFD7C8';
        border = isActive ? 'rgba(247, 241, 227, 0.28)' : 'rgba(223, 215, 200, 0.22)';
      }

      // Subtle shadow
      ctx.fillStyle = 'rgba(36, 32, 28, 0.16)';
      this.roundRect(ctx, m + 1, m + 2, size, size, 5);
      ctx.fill();

      // Tile body
      ctx.fillStyle = bg;
      this.roundRect(ctx, m, m, size, size, 5);
      ctx.fill();

      // Inner seal/carved frame
      ctx.strokeStyle = border;
      ctx.lineWidth = isProp ? 1.5 : 1;
      this.roundRect(ctx, m + 2.5, m + 2.5, size - 5, size - 5, 3);
      ctx.stroke();

      // If TEXT IS YOU, pulse a subtle golden ring
      if (isYou) {
        const pulse = 0.55 + 0.45 * Math.sin(now / 220);
        ctx.strokeStyle = `rgba(200, 146, 42, ${pulse})`;
        ctx.lineWidth = 2;
        this.roundRect(ctx, m - 1.5, m - 1.5, size + 3, size + 3, 6);
        ctx.stroke();
      }

      // Character
      ctx.fillStyle = fg;
      ctx.font = `600 ${Math.round(size * 0.58)}px "Songti SC", "Noto Serif SC", "STSong", "SimSun", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph, ts / 2, ts / 2 + size * 0.03);
    }

    drawObject(ctx, e, ts, wallSet, isYou, isWin, now) {
      const cx = ts / 2;
      const cy = ts / 2;

      // Subtle win halo if any object (like rock) becomes WIN
      if (isWin && e.kind !== 'flag') {
        const pulse = 0.22 + 0.14 * Math.sin(now / 280);
        ctx.fillStyle = `rgba(200, 146, 42, ${pulse})`;
        ctx.beginPath();
        ctx.arc(cx, cy, ts * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }

      switch (e.kind) {
        case 'wall':
          this.drawWall(ctx, e, ts, wallSet);
          break;
        case 'person':
          this.drawPerson(ctx, e, ts, now);
          break;
        case 'rock':
          this.drawRock(ctx, ts, isYou);
          break;
        case 'flag':
          this.drawFlag(ctx, ts, now);
          break;
        case 'water':
          this.drawWater(ctx, ts, now, e.x + e.y);
          break;
        case 'fire':
          this.drawFire(ctx, ts, now, e.id);
          break;
        case 'ice':
          this.drawIce(ctx, ts);
          break;
        case 'door':
          this.drawDoor(ctx, ts);
          break;
        case 'key':
          this.drawKey(ctx, ts);
          break;
        case 'thorn':
          this.drawThorn(ctx, ts);
          break;
        case 'bamboo':
          this.drawBamboo(ctx, ts, now, e.id);
          break;
      }

      // If a non-person object is YOU (e.g., 石是你), show a tiny red seal dot on top-right
      if (isYou && e.kind !== 'person') {
        const pulse = 0.65 + 0.35 * Math.sin(now / 220);
        ctx.strokeStyle = `rgba(184, 59, 42, ${pulse})`;
        ctx.lineWidth = 2;
        this.roundRect(ctx, ts * 0.1, ts * 0.1, ts * 0.8, ts * 0.8, 6);
        ctx.stroke();
      }
    }

    drawWall(ctx, e, ts, wallSet) {
      const hasL = wallSet.has(`${e.x - 1},${e.y}`);
      const hasR = wallSet.has(`${e.x + 1},${e.y}`);
      const hasU = wallSet.has(`${e.x},${e.y - 1}`);
      const hasD = wallSet.has(`${e.x},${e.y + 1}`);

      const m = ts * 0.12;
      const x = hasL ? 0 : m;
      const y = hasU ? 0 : m;
      const w = ts - (hasL ? 0 : m) - (hasR ? 0 : m);
      const h = ts - (hasU ? 0 : m) - (hasD ? 0 : m);

      ctx.fillStyle = '#4A4642';
      ctx.fillRect(x, y, w, h);

      // Top stone highlight
      ctx.fillStyle = '#635E58';
      ctx.fillRect(x + 2, y + 2, Math.max(0, w - 4), Math.max(2, ts * 0.12));

      // Subtle brick joint
      ctx.strokeStyle = 'rgba(30, 27, 24, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.beginPath();
      ctx.moveTo(x + 2, ts * 0.52);
      ctx.lineTo(x + w - 2, ts * 0.52);
      ctx.stroke();
    }

    drawPerson(ctx, e, ts, now) {
      const cx = ts / 2;
      const breathe = Math.sin(now / 360) * (ts * 0.018);

      // Shadow
      ctx.fillStyle = 'rgba(36, 32, 28, 0.14)';
      ctx.beginPath();
      ctx.ellipse(cx, ts * 0.84, ts * 0.24, ts * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ink scholar robe
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.moveTo(cx, ts * 0.36 + breathe);
      ctx.quadraticCurveTo(ts * 0.74, ts * 0.52, ts * 0.72, ts * 0.80);
      ctx.quadraticCurveTo(cx, ts * 0.86, ts * 0.28, ts * 0.80);
      ctx.quadraticCurveTo(ts * 0.26, ts * 0.52, cx, ts * 0.36 + breathe);
      ctx.fill();

      // Vermilion sash / ribbon accent
      ctx.fillStyle = PALETTE.sealRed;
      ctx.fillRect(ts * 0.36, ts * 0.56 + breathe, ts * 0.28, ts * 0.075);

      // Head
      ctx.fillStyle = '#FAF3E4';
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = Math.max(1.5, ts * 0.04);
      ctx.beginPath();
      ctx.arc(cx, ts * 0.30 + breathe, ts * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bamboo hat / topknot
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.arc(cx, ts * 0.14 + breathe, ts * 0.065, 0, Math.PI * 2);
      ctx.fill();

      // Eyes showing facing direction
      let ex = 0, ey = 0;
      if (e.dir === 'left') ex = -ts * 0.04;
      else if (e.dir === 'right') ex = ts * 0.04;
      else if (e.dir === 'up') ey = -ts * 0.03;
      else if (e.dir === 'down') ey = ts * 0.03;

      ctx.fillStyle = PALETTE.ink;
      const eyeR = Math.max(1.3, ts * 0.028);
      ctx.beginPath();
      ctx.arc(cx - ts * 0.05 + ex, ts * 0.31 + breathe + ey, eyeR, 0, Math.PI * 2);
      ctx.arc(cx + ts * 0.05 + ex, ts * 0.31 + breathe + ey, eyeR, 0, Math.PI * 2);
      ctx.fill();
    }

    drawRock(ctx, ts) {
      // Ink-wash mountain boulder
      ctx.fillStyle = 'rgba(36, 32, 28, 0.12)';
      ctx.beginPath();
      ctx.ellipse(ts * 0.5, ts * 0.80, ts * 0.32, ts * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#8B8175';
      ctx.strokeStyle = '#4B443C';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ts * 0.22, ts * 0.72);
      ctx.lineTo(ts * 0.28, ts * 0.34);
      ctx.lineTo(ts * 0.52, ts * 0.22);
      ctx.lineTo(ts * 0.76, ts * 0.38);
      ctx.lineTo(ts * 0.80, ts * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Highlight facet
      ctx.fillStyle = '#ADA395';
      ctx.beginPath();
      ctx.moveTo(ts * 0.28, ts * 0.34);
      ctx.lineTo(ts * 0.52, ts * 0.22);
      ctx.lineTo(ts * 0.50, ts * 0.52);
      ctx.lineTo(ts * 0.26, ts * 0.56);
      ctx.closePath();
      ctx.fill();
    }

    drawFlag(ctx, ts, now) {
      const wave = Math.sin(now / 260) * (ts * 0.045);

      // Soft golden aura
      const glow = 0.16 + 0.08 * Math.sin(now / 340);
      ctx.fillStyle = `rgba(200, 146, 42, ${glow})`;
      ctx.beginPath();
      ctx.arc(ts * 0.52, ts * 0.45, ts * 0.36, 0, Math.PI * 2);
      ctx.fill();

      // Pole
      ctx.strokeStyle = '#5B432C';
      ctx.lineWidth = Math.max(2, ts * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ts * 0.30, ts * 0.84);
      ctx.lineTo(ts * 0.30, ts * 0.18);
      ctx.stroke();

      // Pennant banner
      ctx.fillStyle = PALETTE.gold;
      ctx.strokeStyle = '#8F6214';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(ts * 0.32, ts * 0.21);
      ctx.quadraticCurveTo(ts * 0.58, ts * 0.18 + wave, ts * 0.82, ts * 0.32 - wave);
      ctx.quadraticCurveTo(ts * 0.58, ts * 0.46 + wave, ts * 0.32, ts * 0.50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Top finial
      ctx.fillStyle = PALETTE.sealRed;
      ctx.beginPath();
      ctx.arc(ts * 0.30, ts * 0.17, ts * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }

    drawWater(ctx, ts, now, seed) {
      const m = 1.5;
      ctx.fillStyle = PALETTE.water;
      this.roundRect(ctx, m, m, ts - m * 2, ts - m * 2, 4);
      ctx.fill();

      // Animated wave ripples
      const shift = Math.sin(now / 450 + seed * 0.8) * (ts * 0.05);
      ctx.strokeStyle = 'rgba(230, 244, 250, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      for (let row = 0; row < 2; row++) {
        const y = ts * (0.36 + row * 0.28);
        ctx.beginPath();
        ctx.moveTo(ts * 0.18 + shift, y);
        ctx.quadraticCurveTo(ts * 0.34 + shift, y - ts * 0.08, ts * 0.50 + shift, y);
        ctx.quadraticCurveTo(ts * 0.66 + shift, y + ts * 0.08, ts * 0.82 + shift, y);
        ctx.stroke();
      }
    }

    drawFire(ctx, ts, now, seed) {
      const flicker = Math.sin(now / 120 + seed) * (ts * 0.04);

      // Outer flame
      ctx.fillStyle = '#D44828';
      ctx.beginPath();
      ctx.moveTo(ts * 0.50 + flicker, ts * 0.14);
      ctx.quadraticCurveTo(ts * 0.82, ts * 0.44, ts * 0.72, ts * 0.78);
      ctx.quadraticCurveTo(ts * 0.50, ts * 0.88, ts * 0.28, ts * 0.78);
      ctx.quadraticCurveTo(ts * 0.18, ts * 0.44, ts * 0.50 + flicker, ts * 0.14);
      ctx.fill();

      // Inner gold core
      ctx.fillStyle = '#F2B441';
      ctx.beginPath();
      ctx.moveTo(ts * 0.50 - flicker * 0.6, ts * 0.34);
      ctx.quadraticCurveTo(ts * 0.66, ts * 0.54, ts * 0.60, ts * 0.76);
      ctx.quadraticCurveTo(ts * 0.50, ts * 0.82, ts * 0.40, ts * 0.76);
      ctx.quadraticCurveTo(ts * 0.34, ts * 0.54, ts * 0.50 - flicker * 0.6, ts * 0.34);
      ctx.fill();
    }

    drawIce(ctx, ts) {
      const m = ts * 0.08;
      ctx.fillStyle = PALETTE.ice;
      ctx.strokeStyle = '#5A8D9E';
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, m, m, ts - m * 2, ts - m * 2, 5);
      ctx.fill();
      ctx.stroke();

      // Crystal shine
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ts * 0.24, ts * 0.38);
      ctx.lineTo(ts * 0.38, ts * 0.24);
      ctx.moveTo(ts * 0.26, ts * 0.56);
      ctx.lineTo(ts * 0.56, ts * 0.26);
      ctx.stroke();
    }

    drawDoor(ctx, ts) {
      const m = ts * 0.10;
      ctx.fillStyle = PALETTE.door;
      ctx.strokeStyle = PALETTE.doorDark;
      ctx.lineWidth = 2;
      this.roundRect(ctx, m, m, ts - m * 2, ts - m * 2, 4);
      ctx.fill();
      ctx.stroke();

      // Double door seam & traditional brass knockers
      ctx.beginPath();
      ctx.moveTo(ts * 0.5, m);
      ctx.lineTo(ts * 0.5, ts - m);
      ctx.stroke();

      ctx.strokeStyle = '#E0B253';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ts * 0.37, ts * 0.52, ts * 0.07, 0, Math.PI * 2);
      ctx.arc(ts * 0.63, ts * 0.52, ts * 0.07, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawKey(ctx, ts) {
      ctx.strokeStyle = '#B88322';
      ctx.fillStyle = '#E3B448';
      ctx.lineWidth = Math.max(2, ts * 0.06);
      ctx.lineCap = 'round';

      // Ring
      ctx.beginPath();
      ctx.arc(ts * 0.32, ts * 0.50, ts * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Shaft & teeth
      ctx.beginPath();
      ctx.moveTo(ts * 0.47, ts * 0.50);
      ctx.lineTo(ts * 0.80, ts * 0.50);
      ctx.moveTo(ts * 0.66, ts * 0.50);
      ctx.lineTo(ts * 0.66, ts * 0.64);
      ctx.moveTo(ts * 0.78, ts * 0.50);
      ctx.lineTo(ts * 0.78, ts * 0.62);
      ctx.stroke();
    }

    drawThorn(ctx, ts) {
      const cx = ts / 2, cy = ts / 2;
      ctx.fillStyle = '#33282B';
      ctx.strokeStyle = PALETTE.sealRed;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const spikes = 8;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? ts * 0.38 : ts * 0.15;
        const a = (Math.PI * i) / spikes;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    drawBamboo(ctx, ts, now, seed) {
      const sway = Math.sin(now / 600 + seed) * (ts * 0.025);
      ctx.strokeStyle = PALETTE.bamboo;
      ctx.lineWidth = Math.max(2.5, ts * 0.08);
      ctx.lineCap = 'round';

      // Two stalks
      ctx.beginPath();
      ctx.moveTo(ts * 0.38, ts * 0.84);
      ctx.lineTo(ts * 0.38 + sway, ts * 0.22);
      ctx.moveTo(ts * 0.62, ts * 0.84);
      ctx.lineTo(ts * 0.62 + sway, ts * 0.30);
      ctx.stroke();

      // Bamboo nodes
      ctx.strokeStyle = '#345336';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ts * 0.32, ts * 0.54);
      ctx.lineTo(ts * 0.44, ts * 0.54);
      ctx.moveTo(ts * 0.56, ts * 0.58);
      ctx.lineTo(ts * 0.68, ts * 0.58);
      ctx.stroke();

      // Leaves
      ctx.fillStyle = PALETTE.bambooLight;
      ctx.beginPath();
      ctx.ellipse(ts * 0.25 + sway, ts * 0.34, ts * 0.12, ts * 0.045, -0.5, 0, Math.PI * 2);
      ctx.ellipse(ts * 0.74 + sway, ts * 0.38, ts * 0.12, ts * 0.045, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  root.YCFS_Renderer = Renderer;
})(window);
