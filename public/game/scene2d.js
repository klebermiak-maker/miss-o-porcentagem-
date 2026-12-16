/**
 * ControlRoom2D — Modo Alternativo 2D Completo e Interativo (HTML5 Canvas 2D)
 * Ativado automaticamente quando WebGL não está disponível ou em Chromebooks com GPU limitada.
 * Preserva 100% da estética da Sala Técnica: 4 tanques luminosos com marcações 10/25/50/75/100%,
 * bancada central com 6 botões táteis clicáveis, tubulações neon pulsantes, lasers e confetes!
 */

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export class ControlRoom2D {
  constructor(container, audioEngine) {
    this.container = container;
    this.audio = audioEngine;
    this.mode = '2d';
    this.isDisposed = false;
    this.frameId = 0;
    this.lastTime = performance.now();
    this.elapsed = 0;

    this.activeTankIndex = 0;
    this.pipePulseTimer = 0;
    this.errorFlashTimer = 0;
    this.victoryMode = false;
    this.liquidTheme = 'classic';

    const btnColors = ['#ef4444', '#f97316', '#facc15', '#10b981', '#06b6d4', '#3b82f6'];
    this.deskButtons = btnColors.map((color, i) => ({
      index: i, color, press: 0, rect: { x: 0, y: 0, w: 0, h: 0 }
    }));

    this.tanks = ['T-01', 'T-02', 'T-03', 'T-04'].map((code, idx) => ({
      index: idx,
      code,
      currentRatio: 0.15 + idx * 0.15,
      targetRatio: 0.15 + idx * 0.15,
      stabilized: false,
      hitFlash: 0,
      rect: { x: 0, y: 0, w: 0, h: 0 },
      bubbles: Array.from({ length: 6 }, (_, b) => ({
        xFrac: 0.2 + ((b * 17) % 60) / 100,
        phase: b * 0.63,
        speed: 0.45 + (b % 3) * 0.18,
        r: 3 + (b % 3)
      }))
    }));

    this.presetPills = [
      { percent: 25, frac: '1/4', color: '#38bdf8', press: 0, hover: false, pulseRing: 0, rect: { x: 0, y: 0, w: 0, h: 0 } },
      { percent: 50, frac: '1/2', color: '#facc15', press: 0, hover: false, pulseRing: 0, rect: { x: 0, y: 0, w: 0, h: 0 } },
      { percent: 75, frac: '3/4', color: '#34d399', press: 0, hover: false, pulseRing: 0, rect: { x: 0, y: 0, w: 0, h: 0 } },
      { percent: 100, frac: '1/1', color: '#22d3ee', press: 0, hover: false, pulseRing: 0, rect: { x: 0, y: 0, w: 0, h: 0 } }
    ];
    this.onPresetSelected = null;
    this.fluidSloshEnabled = this.audio && typeof this.audio.isFluidSloshEnabled === 'function'
      ? this.audio.isFluidSloshEnabled()
      : true;
    this.audioEmitterPill = {
      color: this.fluidSloshEnabled ? '#22d3ee' : '#fb7185',
      press: 0,
      hover: false,
      pulseRing: 0,
      rect: { x: 0, y: 0, w: 0, h: 0 }
    };
    this.holoSparks = [];
    this._holoHoverSparkAccum = 0;

    this.laser = { life: 0, maxLife: 0.3, sx: 0, sy: 0, ex: 0, ey: 0, color: '#38bdf8' };
    this.confetti = [];

    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('aria-label', 'Cenário 2D Interativo da Sala Técnica de Controle com 4 tanques de energia');
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.display = 'block';
    this.ctx = this.canvas.getContext('2d');

    this.container.querySelectorAll('canvas').forEach((c) => c.remove());
    this.container.prepend(this.canvas);

    this._onResize = () => this.onResize();
    this._onPointerDown = (e) => this.handlePointer(e, true);
    this._onPointerMove = (e) => this.handlePointer(e, false);
    this._onPointerLeave = () => {
      this.presetPills.forEach((p) => { p.hover = false; });
      this.audioEmitterPill.hover = false;
      this.canvas.style.cursor = 'default';
    };

    window.addEventListener('resize', this._onResize);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerleave', this._onPointerLeave);

    this.onResize();
    this.startLoop();
  }

  onResize() {
    if (this.isDisposed) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.width = w;
    this.height = h;
    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  handlePointer(event, isClick) {
    const rect = this.canvas.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;

    let hit = false;
    for (let i = 0; i < this.presetPills.length; i++) {
      const pill = this.presetPills[i];
      const r = pill.rect;
      const inside = px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
      const wasHover = pill.hover;
      pill.hover = inside;
      if (inside) {
        hit = true;
        if (!wasHover && !isClick) {
          this.spawnHoloPillSparks(pill, 'hoverEnter');
        }
        if (isClick) {
          pill.press = 1.0;
          pill.pulseRing = 1.0;
          if (this.audio) this.audio.playButtonLaserClick(i + 1);
          this.setTankLevel(this.activeTankIndex, pill.percent / 100, false);
          this.fireLaserBeam(this.activeTankIndex, pill.color, -1);
          this.spawnHoloPillSparks(pill, 'click');
          if (typeof this.onPresetSelected === 'function') {
            this.onPresetSelected(pill.percent, this.activeTankIndex);
          }
        }
      }
    }
    const ep = this.audioEmitterPill;
    if (ep) {
      const er = ep.rect;
      const insideAudio = px >= er.x && px <= er.x + er.w && py >= er.y && py <= er.y + er.h;
      const wasAudioHover = ep.hover;
      ep.hover = insideAudio;
      if (insideAudio) {
        hit = true;
        if (!wasAudioHover && !isClick) {
          this.spawnHoloPillSparks(ep, 'hoverEnter');
        }
        if (isClick) {
          let nextEnabled = !this.fluidSloshEnabled;
          if (this.audio && typeof this.audio.toggleFluidSlosh === 'function') {
            nextEnabled = this.audio.toggleFluidSlosh();
          }
          this.fluidSloshEnabled = nextEnabled;
          ep.color = nextEnabled ? '#22d3ee' : '#fb7185';
          ep.press = 1.0;
          ep.pulseRing = 1.0;
          this.spawnHoloPillSparks(ep, 'click');
          if (nextEnabled && this.audio && typeof this.audio.playFluidSlosh === 'function') {
            const activeT = this.tanks[this.activeTankIndex];
            this.audio.playFluidSlosh(0.62, activeT ? activeT.currentRatio : 0.5, true);
          }
        }
      }
    }
    if (!hit) {
      for (const btn of this.deskButtons) {
        const r = btn.rect;
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
          hit = true;
          if (isClick) {
            this.triggerDeskButtonPress(btn.index);
            if (this.audio) this.audio.playButtonLaserClick(btn.index);
            this.fireLaserBeam(this.activeTankIndex, btn.color, btn.index);
          }
          break;
        }
      }
    }
    if (!hit) {
      for (const tank of this.tanks) {
        const r = tank.rect;
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
          hit = true;
          if (isClick) {
            if (this.audio) this.audio.playEnergyShot(tank.currentRatio);
            this.triggerDeskButtonPress(tank.index + 1);
            this.fireLaserBeam(tank.index, this.getLiquidHex(tank.currentRatio, tank.stabilized), tank.index + 1);
          }
          break;
        }
      }
    }
    this.canvas.style.cursor = hit ? 'pointer' : 'default';
  }

  setLiquidTheme(themeId = 'classic', animatePulse = true) {
    const valid = ['classic', 'neon-blue', 'plasma-purple', 'radioactive-green', 'solar-magma'];
    this.liquidTheme = valid.includes(themeId) ? themeId : 'classic';
    if (animatePulse) {
      this.tanks.forEach((t) => { t.hitFlash = 0.65; });
    }
  }

  getLiquidHex(ratio, stabilized) {
    if (this.liquidTheme === 'neon-blue') {
      if (stabilized) return '#67e8f9';
      if (ratio < 0.35) return '#0284c7';
      if (ratio < 0.75) return '#00d4ff';
      return '#38f9ff';
    }
    if (this.liquidTheme === 'plasma-purple') {
      if (stabilized) return '#f0abfc';
      if (ratio < 0.35) return '#7e22ce';
      if (ratio < 0.75) return '#a855f7';
      return '#e879f9';
    }
    if (this.liquidTheme === 'radioactive-green') {
      if (stabilized) return '#a3ff12';
      if (ratio < 0.35) return '#16a34a';
      if (ratio < 0.75) return '#4ade80';
      return '#39ff14';
    }
    if (this.liquidTheme === 'solar-magma') {
      if (stabilized) return '#fde047';
      if (ratio < 0.35) return '#dc2626';
      if (ratio < 0.75) return '#ff6b00';
      return '#facc15';
    }
    if (stabilized) return '#06b6d4';
    if (ratio < 0.35) return '#ef4444';
    if (ratio < 0.75) return '#f59e0b';
    return '#10b981';
  }

  setTankLevel(tankIndex, ratio, stabilized = false) {
    const tank = this.tanks[tankIndex];
    if (!tank) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    const delta = clamped - tank.targetRatio;
    if (Math.abs(delta) > 0.005 && this.audio && typeof this.audio.playFluidSlosh === 'function') {
      this.audio.playFluidSlosh(Math.min(1.0, 0.35 + Math.abs(delta) * 1.15), clamped, delta >= 0);
    }
    tank.targetRatio = clamped;
    tank.stabilized = stabilized;
  }

  setActiveTank(tankIndex) {
    this.activeTankIndex = tankIndex % 4;
  }

  resetRoomForNewGame() {
    this.victoryMode = false;
    this.tanks.forEach((t) => {
      t.targetRatio = 0.15;
      t.stabilized = false;
    });
    this.setActiveTank(0);
  }

  triggerDeskButtonPress(btnIdx = 0) {
    const b = this.deskButtons[btnIdx % this.deskButtons.length];
    if (b) b.press = 1.0;
  }

  fireLaserBeam(tankIndex, colorHex = 0x38bdf8, fromBtnIndex = -1) {
    const tank = this.tanks[tankIndex % 4];
    if (!tank) return;
    const color = typeof colorHex === 'number' ? '#' + colorHex.toString(16).padStart(6, '0') : colorHex;
    const btn = fromBtnIndex >= 0 ? this.deskButtons[fromBtnIndex % this.deskButtons.length] : null;
    const sx = btn && btn.rect.w > 0 ? btn.rect.x + btn.rect.w / 2 : this.width / 2;
    const sy = btn && btn.rect.h > 0 ? btn.rect.y : this.height * 0.52;
    const ex = tank.rect.x + tank.rect.w / 2;
    const ey = tank.rect.y + tank.rect.h * (1 - Math.max(0.2, tank.currentRatio) * 0.7);
    this.laser = { life: 0.3, maxLife: 0.3, sx, sy, ex, ey, color };
    tank.hitFlash = 1.0;
  }

  triggerSuccessEffect(tankIndex) {
    if (this.tanks[tankIndex]) this.tanks[tankIndex].stabilized = true;
    this.pipePulseTimer = 2.6;
    this.spawnConfetti(tankIndex);
    this.deskButtons.forEach((b, i) => { b.press = 0.85 - i * 0.08; });
  }

  triggerErrorEffect() {
    this.errorFlashTimer = 0.8;
  }

  setVictoryMode(enabled) {
    this.victoryMode = enabled;
    if (enabled) {
      this.pipePulseTimer = 6.0;
      this.tanks.forEach((t) => {
        t.targetRatio = 1.0;
        t.stabilized = true;
      });
      this.spawnConfetti(-1);
    }
  }

  spawnConfetti(tankIndex) {
    const palette = ['#facc15', '#10b981', '#38bdf8', '#f43f5e', '#a855f7', '#fb923c'];
    const cx = tankIndex >= 0 && this.tanks[tankIndex] ? this.tanks[tankIndex].rect.x + this.tanks[tankIndex].rect.w / 2 : this.width / 2;
    for (let i = 0; i < 65; i++) {
      this.confetti.push({
        x: cx + (Math.random() - 0.5) * 260,
        y: 80 + Math.random() * 80,
        vx: (Math.random() - 0.5) * 200,
        vy: -120 - Math.random() * 140,
        size: 6 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        rotVel: (Math.random() - 0.5) * 8,
        color: palette[i % palette.length],
        life: 2.2 + Math.random() * 1.1
      });
    }
  }

  spawnHoloPillSparks(pill, mode = 'hover') {
    if (!pill || !pill.rect || pill.rect.w <= 0) return;
    const isClick = mode === 'click';
    const isHoverEnter = mode === 'hoverEnter';
    const count = isClick ? 24 : (isHoverEnter ? 7 : 2);
    const cx = pill.rect.x + pill.rect.w / 2;
    const cy = pill.rect.y + pill.rect.h / 2;
    const rx = pill.rect.w * 0.48;
    const ry = pill.rect.h * 0.48;

    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sx = cx + Math.cos(ang) * rx * (0.8 + Math.random() * 0.25);
      const sy = cy + Math.sin(ang) * ry * (0.8 + Math.random() * 0.25);
      const speed = isClick ? (75 + Math.random() * 145) : (isHoverEnter ? (32 + Math.random() * 55) : (18 + Math.random() * 36));
      const maxLife = isClick ? (0.4 + Math.random() * 0.38) : (0.45 + Math.random() * 0.4);
      this.holoSparks.push({
        x: sx,
        y: sy,
        vx: Math.cos(ang) * speed,
        vy: isClick ? (Math.sin(ang) * speed - 24) : (Math.sin(ang) * speed * 0.45 - 32 - Math.random() * 28),
        life: maxLife,
        maxLife,
        size: isClick ? (2.2 + Math.random() * 2.4) : (1.5 + Math.random() * 1.6),
        color: pill.color,
        isBurst: isClick
      });
    }
    if (this.holoSparks.length > 140) {
      this.holoSparks.splice(0, this.holoSparks.length - 140);
    }
  }

  draw(dt) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    if (!w || !h) return;

    this.elapsed += dt;
    if (this.pipePulseTimer > 0) this.pipePulseTimer = Math.max(0, this.pipePulseTimer - dt);
    if (this.errorFlashTimer > 0) this.errorFlashTimer = Math.max(0, this.errorFlashTimer - dt);

    // 1. Background Wall & Ceramic Floor
    const wallH = Math.min(h * 0.56, 460);
    const bgGrad = ctx.createLinearGradient(0, 0, 0, wallH);
    bgGrad.addColorStop(0, '#122645');
    bgGrad.addColorStop(1, '#1e3a63');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, wallH);

    // Subtle schematic wall grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 56); ctx.lineTo(x, wallH); ctx.stroke();
    }
    for (let y = 56; y < wallH; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Yellow safety stripe
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, wallH - 10, w, 10);

    // Floor gradient
    const floorGrad = ctx.createLinearGradient(0, wallH, 0, h);
    floorGrad.addColorStop(0, '#a7bed8');
    floorGrad.addColorStop(1, '#718fb2');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, wallH, w, h - wallH);

    // 2. Pulsing Neon Pipes along ceiling & connecting to tanks
    const celebrating = this.pipePulseTimer > 0 || this.victoryMode;
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * (celebrating ? 9 : 2.5));
    const pipeGlowColor = celebrating ? (pulse > 0.5 ? '#facc15' : '#06b6d4') : '#38bdf8';

    // Ceiling main bus pipe
    const topPipeY = 74;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(w * 0.08, topPipeY);
    ctx.lineTo(w * 0.92, topPipeY);
    ctx.stroke();

    ctx.strokeStyle = pipeGlowColor;
    ctx.lineWidth = 4;
    ctx.globalAlpha = celebrating ? 0.95 : 0.45 + pulse * 0.35;
    ctx.beginPath();
    ctx.moveTo(w * 0.08, topPipeY);
    ctx.lineTo(w * 0.92, topPipeY);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // 3. Back Wall Reference Board (10%, 25%, 50%, 75%, 100%)
    const boardW = Math.min(280, w * 0.3);
    const boardH = 92;
    const boardX = (w - boardW) / 2;
    const boardY = 92;
    if (w > 640) {
      drawRoundedRect(ctx, boardX, boardY, boardW, boardH, 10);
      ctx.fillStyle = '#0f213d';
      ctx.fill();
      ctx.strokeStyle = '#3b5984';
      ctx.lineWidth = 3;
      ctx.stroke();

      const refs = [
        { lbl: '10%', h: 12, col: '#ef4444' },
        { lbl: '25%', h: 24, col: '#f97316' },
        { lbl: '50%', h: 38, col: '#facc15' },
        { lbl: '75%', h: 52, col: '#10b981' },
        { lbl: '100%', h: 64, col: '#06b6d4' }
      ];
      const step = boardW / 5;
      refs.forEach((r, idx) => {
        const bx = boardX + idx * step + step * 0.22;
        const bw = step * 0.56;
        const by = boardY + boardH - 22 - r.h;
        drawRoundedRect(ctx, bx, by, bw, r.h, 4);
        ctx.fillStyle = r.col;
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 11px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(r.lbl, bx + bw / 2, boardY + boardH - 7);
      });
    }

    // 3b. Floating Holographic Quick Preset Pills (25%, 50%, 75%, 100%)
    const pillW = Math.min(72, Math.max(52, w * 0.068));
    const pillH = 34;
    const pillGap = 10;
    const totalPillsW = pillW * 4 + pillGap * 3;
    const pillsStartX = (w - totalPillsW) / 2;
    const pillsBaseY = w > 640 ? boardY + boardH + 16 : 94;
    const activeTankForPills = this.tanks[this.activeTankIndex];
    const activePct2d = activeTankForPills ? Math.round(activeTankForPills.targetRatio * 100) : -1;

    this.presetPills.forEach((pill, i) => {
      if (pill.press > 0) pill.press = Math.max(0, pill.press - dt * 5);
      const bob = Math.sin(this.elapsed * 2.5 + i * 0.9) * 2.5;
      const x = pillsStartX + i * (pillW + pillGap);
      const y = pillsBaseY + bob - (pill.hover ? 3 : 0) + pill.press * 3;
      pill.rect = { x, y, w: pillW, h: pillH };
      const matched = Math.abs(activePct2d - pill.percent) <= 1;

      ctx.save();
      drawRoundedRect(ctx, x, y, pillW, pillH, pillH / 2);
      ctx.fillStyle = matched || pill.hover ? 'rgba(15, 35, 68, 0.92)' : 'rgba(8, 22, 46, 0.82)';
      ctx.fill();
      ctx.strokeStyle = pill.color;
      ctx.lineWidth = matched || pill.hover ? 2.6 : 1.8;
      ctx.shadowColor = pill.color;
      ctx.shadowBlur = matched || pill.hover ? 12 : 5;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 14px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${pill.percent}%`, x + pillW / 2, y + pillH / 2);

      if (pill.pulseRing > 0) {
        pill.pulseRing = Math.max(0, pill.pulseRing - dt * 2.8);
        const pad = (1 - pill.pulseRing) * 14;
        ctx.globalAlpha = pill.pulseRing * pill.pulseRing * 0.85;
        drawRoundedRect(ctx, x - pad, y - pad * 0.65, pillW + pad * 2, pillH + pad * 1.3, (pillH + pad * 1.3) / 2);
        ctx.strokeStyle = pill.color;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      ctx.restore();

      if (pill.hover) {
        this._holoHoverSparkAccum += dt * 16;
        while (this._holoHoverSparkAccum >= 1) {
          this._holoHoverSparkAccum -= 1;
          this.spawnHoloPillSparks(pill, 'hover');
        }
      }
    });

    // 3c. Floating Holographic Audio Emitter Control Pill (Fluid Slosh SFX Toggle)
    const ep = this.audioEmitterPill;
    if (ep) {
      if (ep.press > 0) ep.press = Math.max(0, ep.press - dt * 5);
      const isOn = this.fluidSloshEnabled;
      ep.color = isOn ? '#22d3ee' : '#fb7185';
      const epW = 148;
      const epH = 28;
      const epX = (w - epW) / 2;
      const epY = pillsBaseY + pillH + 10 + Math.sin(this.elapsed * 2.15 + 1.8) * 2 - (ep.hover ? 2 : 0) + ep.press * 3;
      ep.rect = { x: epX, y: epY, w: epW, h: epH };

      ctx.save();
      drawRoundedRect(ctx, epX, epY, epW, epH, epH / 2);
      ctx.fillStyle = isOn ? 'rgba(6, 36, 62, 0.88)' : 'rgba(42, 18, 32, 0.86)';
      ctx.fill();
      ctx.strokeStyle = ep.color;
      ctx.lineWidth = ep.hover ? 2.5 : 1.8;
      ctx.shadowColor = ep.color;
      ctx.shadowBlur = ep.hover ? 12 : 6;
      ctx.stroke();

      // Radiating acoustic wave arcs on both sides when ON
      if (isOn) {
        for (let r = 0; r < 2; r++) {
          const cyc = (this.elapsed * 1.1 + r * 0.5) % 1;
          ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.7;
          ctx.strokeStyle = ep.color;
          ctx.lineWidth = 1.6;
          const rad = 7 + cyc * 11;
          ctx.beginPath();
          ctx.arc(epX - 2, epY + epH / 2, rad, Math.PI * 0.65, Math.PI * 1.35);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(epX + epW + 2, epY + epH / 2, rad, -Math.PI * 0.35, Math.PI * 0.35);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`SLOSH SFX · ${isOn ? 'ON' : 'OFF'}`, epX + epW / 2, epY + epH / 2);

      if (ep.pulseRing > 0) {
        ep.pulseRing = Math.max(0, ep.pulseRing - dt * 2.8);
        const pad = (1 - ep.pulseRing) * 14;
        ctx.globalAlpha = ep.pulseRing * ep.pulseRing * 0.85;
        drawRoundedRect(ctx, epX - pad, epY - pad * 0.65, epW + pad * 2, epH + pad * 1.3, (epH + pad * 1.3) / 2);
        ctx.strokeStyle = ep.color;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      ctx.restore();

      if (ep.hover) {
        this._holoHoverSparkAccum += dt * 16;
        while (this._holoHoverSparkAccum >= 1) {
          this._holoHoverSparkAccum -= 1;
          this.spawnHoloPillSparks(ep, 'hover');
        }
      }
    }

    // Interactive Holographic Particle Sparks for Preset Pills
    if (this.holoSparks.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = this.holoSparks.length - 1; i >= 0; i--) {
        const s = this.holoSparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          this.holoSparks.splice(i, 1);
          continue;
        }
        const drag = Math.exp(-(s.isBurst ? 2.5 : 1.5) * dt);
        s.vx *= drag;
        s.vy = s.vy * drag + (s.isBurst ? 65 : -24) * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        const norm = s.life / s.maxLife;
        const speed = Math.hypot(s.vx, s.vy);
        const tailLen = Math.min(14, 3 + speed * 0.08);
        const nx = speed > 0.1 ? s.vx / speed : 0;
        const ny = speed > 0.1 ? s.vy / speed : -1;

        ctx.globalAlpha = Math.min(1, norm * 1.35);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = Math.max(1, s.size * norm);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - nx * tailLen, s.y - ny * tailLen);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, Math.max(0.8, s.size * 0.55 * norm), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. Four Interactive Transparent Energy Tanks
    const tankW = Math.min(92, Math.max(54, w * 0.095));
    const tankH = Math.min(200, Math.max(125, h * 0.27));
    const tankBaseY = Math.min(wallH + 34, h * 0.52);
    const tankPositions = [w * 0.13, w * 0.28, w * 0.72, w * 0.87];

    this.tanks.forEach((tank, idx) => {
      // Smooth damping
      tank.currentRatio += (tank.targetRatio - tank.currentRatio) * Math.min(1, dt * 6);
      if (tank.hitFlash > 0) tank.hitFlash = Math.max(0, tank.hitFlash - dt * 4);

      const cx = tankPositions[idx];
      const tx = cx - tankW / 2;
      const ty = tankBaseY - tankH;
      tank.rect = { x: tx - 8, y: ty - 16, w: tankW + 16, h: tankH + 44 };

      // Vertical riser pipe to ceiling
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(cx, topPipeY);
      ctx.lineTo(cx, ty - 10);
      ctx.stroke();

      // Active floor halo
      const isActive = idx === this.activeTankIndex;
      if (isActive || this.victoryMode) {
        ctx.save();
        ctx.fillStyle = this.victoryMode ? 'rgba(250, 204, 21, 0.35)' : 'rgba(56, 189, 248, 0.32)';
        ctx.beginPath();
        ctx.ellipse(cx, tankBaseY + 18, tankW * 0.72, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Tank top cap
      drawRoundedRect(ctx, tx + 6, ty - 14, tankW - 12, 16, 6);
      ctx.fillStyle = '#334155';
      ctx.fill();

      // Tank glass body
      drawRoundedRect(ctx, tx, ty, tankW, tankH, 12);
      ctx.fillStyle = 'rgba(226, 244, 255, 0.18)';
      ctx.fill();
      ctx.strokeStyle = isActive ? '#38bdf8' : 'rgba(203, 213, 225, 0.65)';
      ctx.lineWidth = isActive ? 3.5 : 2;
      ctx.stroke();

      // Glowing liquid fill
      const pad = 4;
      const maxFillH = tankH - pad * 2;
      const fillH = Math.max(4, maxFillH * tank.currentRatio);
      const fillY = ty + tankH - pad - fillH;
      let col = this.getLiquidHex(tank.currentRatio, tank.stabilized);
      if (this.errorFlashTimer > 0 && isActive) col = '#f59e0b';

      ctx.save();
      drawRoundedRect(ctx, tx + pad, fillY, tankW - pad * 2, fillH, 8);
      ctx.fillStyle = col;
      ctx.fill();

      // Impact flash highlight
      if (tank.hitFlash > 0.02) {
        ctx.fillStyle = `rgba(255,255,255,${(tank.hitFlash * 0.55).toFixed(2)})`;
        ctx.fill();
      }

      // Rising bubbles inside liquid
      if (tank.currentRatio > 0.08) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        tank.bubbles.forEach(b => {
          const prog = (this.elapsed * b.speed + b.phase) % 1;
          const bx = tx + pad + b.xFrac * (tankW - pad * 2);
          const by = ty + tankH - pad - prog * Math.max(8, fillH - 6);
          ctx.beginPath();
          ctx.arc(bx, by, b.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.restore();

      // Scale ticks at 10%, 25%, 50%, 75%, 100%
      [0.1, 0.25, 0.5, 0.75].forEach(frac => {
        const ly = ty + tankH - pad - maxFillH * frac;
        ctx.strokeStyle = frac === 0.5 ? '#facc15' : 'rgba(255,255,255,0.75)';
        ctx.lineWidth = frac === 0.5 ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(tx + 2, ly);
        ctx.lineTo(tx + (frac === 0.5 ? 24 : 15), ly);
        ctx.stroke();
      });

      // Floating Digital LED Percentage Readout hovering above the tank
      const pctNum = Math.round(tank.currentRatio * 100);
      const hoverOff = Math.sin(this.elapsed * 2.4 + idx * 1.4) * 3;
      const ledW = Math.max(66, tankW * 0.96);
      const ledH = 34;
      const ledX = cx - ledW / 2;
      const ledY = ty - 54 + hoverOff;

      // Subtle holographic beam from tank cap to floating LED
      ctx.save();
      ctx.fillStyle = col;
      ctx.globalAlpha = isActive ? 0.22 : 0.11;
      ctx.beginPath();
      ctx.moveTo(cx - 12, ty - 14);
      ctx.lineTo(cx + 12, ty - 14);
      ctx.lineTo(ledX + ledW - 8, ledY + ledH);
      ctx.lineTo(ledX + 8, ledY + ledH);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawRoundedRect(ctx, ledX, ledY, ledW, ledH, 7);
      ctx.fillStyle = '#040b16';
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = isActive ? 2.5 : 1.8;
      ctx.shadowColor = col;
      ctx.shadowBlur = isActive ? 10 : 4;
      ctx.stroke();

      ctx.shadowBlur = 6;
      ctx.fillStyle = col;
      ctx.font = 'bold 16px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${pctNum}%`, cx, ledY + 20);

      // Mini 5-segment LED bar inside hovering readout
      const segs = 5;
      const barPad = 8;
      const segGap = 3;
      const segW = (ledW - barPad * 2 - segGap * (segs - 1)) / segs;
      const litSegs = Math.round((pctNum / 100) * segs);
      ctx.shadowBlur = 0;
      for (let s = 0; s < segs; s++) {
        ctx.fillStyle = s < litSegs ? col : 'rgba(148,163,184,0.22)';
        ctx.fillRect(ledX + barPad + s * (segW + segGap), ledY + ledH - 8, segW, 4);
      }
      ctx.restore();

      // Plinth + Digital Percentage Plaque
      drawRoundedRect(ctx, tx - 6, tankBaseY - 2, tankW + 12, 30, 7);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${tank.code} · ${Math.round(tank.currentRatio * 100)}%`, cx, tankBaseY + 17);
    });

    // 5. Central Control Workbench + 6 Clickable Arcade Buttons
    const deskW = Math.min(300, w * 0.34);
    const deskH = 68;
    const deskX = (w - deskW) / 2;
    const deskY = tankBaseY - 24;

    drawRoundedRect(ctx, deskX, deskY, deskW, deskH, 12);
    ctx.fillStyle = '#1e3a8a';
    ctx.fill();
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Central gauge readout on workbench
    const activeT = this.tanks[this.activeTankIndex] || this.tanks[0];
    ctx.fillStyle = '#09192f';
    drawRoundedRect(ctx, deskX + 14, deskY + 8, deskW - 28, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 12px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`MODO 2D · ${activeT.code} · ${Math.round(activeT.currentRatio * 100)}%`, w / 2, deskY + 23);

    // 6 Tactile Buttons
    const btnGap = 8;
    const btnW = (deskW - 28 - btnGap * 5) / 6;
    const btnY = deskY + 38;
    this.deskButtons.forEach((btn, idx) => {
      btn.press = Math.max(0, btn.press - dt * 5);
      const bx = deskX + 14 + idx * (btnW + btnGap);
      const by = btnY + btn.press * 4;
      btn.rect = { x: bx, y: btnY, w: btnW, h: 22 };
      drawRoundedRect(ctx, bx, by, btnW, 20, 6);
      ctx.fillStyle = btn.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // 6. Active Laser Beam + Impact Ring
    if (this.laser.life > 0) {
      this.laser.life = Math.max(0, this.laser.life - dt);
      const norm = this.laser.life / this.laser.maxLife;
      ctx.save();
      ctx.strokeStyle = this.laser.color;
      ctx.globalAlpha = norm * 0.7;
      ctx.lineWidth = 10 * norm;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.laser.sx, this.laser.sy);
      ctx.lineTo(this.laser.ex, this.laser.ey);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = norm;
      ctx.lineWidth = 3.5 * norm;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(this.laser.ex, this.laser.ey, 12 + (1 - norm) * 34, 0, Math.PI * 2);
      ctx.strokeStyle = this.laser.color;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // 7. Confetti Particles
    if (this.confetti.length > 0) {
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const c = this.confetti[i];
        c.life -= dt;
        if (c.life <= 0) {
          this.confetti.splice(i, 1);
          continue;
        }
        c.vy += 320 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rot += c.rotVel * dt;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        ctx.globalAlpha = Math.min(1, c.life * 2);
        ctx.fillRect(-c.size / 2, -c.size / 3, c.size, c.size * 0.65);
        ctx.restore();
      }
    }
  }

  startLoop() {
    const tick = (now) => {
      if (this.isDisposed) return;
      const dt = Math.min(0.08, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.draw(dt);
      this.frameId = requestAnimationFrame(tick);
    };
    this.frameId = requestAnimationFrame(tick);
  }

  dispose() {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    window.removeEventListener('resize', this._onResize);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerleave', this._onPointerLeave);
    if (this.canvas.parentNode === this.container) {
      this.container.removeChild(this.canvas);
    }
  }
}
