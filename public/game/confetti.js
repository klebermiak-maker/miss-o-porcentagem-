/**
 * FestiveConfetti — Animação festiva em tela cheia (Canvas 2D)
 * Acionada sempre que o aluno acerta TODAS as questões da fase (100% de acertos).
 * Leve para Chromebooks, não bloqueia cliques (pointer-events: none) e respeita reduced-motion.
 */

const PARTY_COLORS = [
  '#facc15', // Ouro
  '#06b6d4', // Ciano energia
  '#10b981', // Verde esmeralda
  '#f97316', // Laranja vibrante
  '#ec4899', // Rosa festivo
  '#8b5cf6', // Violeta
  '#3b82f6', // Azul elétrico
  '#ef4444'  // Vermelho coral
];

const SHAPES = ['ribbon', 'rect', 'circle', 'star'];

function drawStar(ctx, r) {
  const spikes = 5;
  const inner = r * 0.45;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const rad = i % 2 === 0 ? r : inner;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const x = Math.cos(angle) * rad;
    const y = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

export function createConfettiCelebration(canvas) {
  if (!canvas) {
    return { launch() {}, stop() {} };
  }

  const ctx = canvas.getContext('2d');
  let particles = [];
  let frameId = 0;
  let secondWaveTimer = 0;
  let running = false;
  let lastTime = 0;
  let elapsedTotal = 0;
  let width = window.innerWidth;
  let height = window.innerHeight;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth || 800;
    height = window.innerHeight || 600;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeParticle(x, y, vx, vy, maxLife) {
    return {
      x,
      y,
      vx,
      vy,
      w: 7 + Math.random() * 7,
      h: 5 + Math.random() * 9,
      color: PARTY_COLORS[Math.floor(Math.random() * PARTY_COLORS.length)],
      shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 9,
      tilt: Math.random() * Math.PI * 2,
      tiltSpeed: 3 + Math.random() * 5,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 2 + Math.random() * 3,
      swayAmp: 22 + Math.random() * 36,
      gravity: 340 + Math.random() * 190,
      drag: 0.985 + Math.random() * 0.01,
      life: 0,
      maxLife
    };
  }

  function spawnSideCannons(countPerSide) {
    const startY = height * 0.82;
    for (let i = 0; i < countPerSide; i++) {
      // Left cannon firing up-right
      const angleL = (-Math.PI * 0.38) + (Math.random() - 0.5) * 0.55;
      const speedL = 520 + Math.random() * 440;
      particles.push(
        makeParticle(
          -8,
          startY + (Math.random() - 0.5) * 80,
          Math.cos(angleL) * speedL,
          Math.sin(angleL) * speedL,
          4.0 + Math.random() * 1.6
        )
      );

      // Right cannon firing up-left
      const angleR = (-Math.PI * 0.62) + (Math.random() - 0.5) * 0.55;
      const speedR = 520 + Math.random() * 440;
      particles.push(
        makeParticle(
          width + 8,
          startY + (Math.random() - 0.5) * 80,
          Math.cos(angleR) * speedR,
          Math.sin(angleR) * speedR,
          4.0 + Math.random() * 1.6
        )
      );
    }
  }

  function spawnTopShower(count) {
    for (let i = 0; i < count; i++) {
      particles.push(
        makeParticle(
          Math.random() * width,
          -20 - Math.random() * 180,
          (Math.random() - 0.5) * 90,
          120 + Math.random() * 180,
          4.4 + Math.random() * 1.8
        )
      );
    }
  }

  function renderFrame(now) {
    if (!running || !ctx) return;
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsedTotal += dt;

    ctx.clearRect(0, 0, width, height);

    const alive = [];
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife || p.y > height + 40) continue;

      const damp = Math.pow(p.drag, dt * 60);
      p.vx *= damp;
      p.vy = p.vy * damp + p.gravity * dt;
      p.swayPhase += p.swaySpeed * dt;
      p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      p.tilt += p.tiltSpeed * dt;

      const fadeStart = p.maxLife * 0.72;
      const alpha = p.life > fadeStart ? Math.max(0, 1 - (p.life - fadeStart) / (p.maxLife - fadeStart)) : 1;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      const scaleX = Math.max(0.22, Math.abs(Math.cos(p.tilt)));
      ctx.scale(scaleX, 1);
      ctx.fillStyle = p.color;

      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'star') {
        drawStar(ctx, p.w * 0.62);
      } else if (p.shape === 'ribbon') {
        ctx.fillRect(-p.w * 0.7, -p.h * 0.25, p.w * 1.4, p.h * 0.5);
      } else {
        ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
      }
      ctx.restore();

      alive.push(p);
    }

    particles = alive;

    if (particles.length > 0 && elapsedTotal < 7.5) {
      frameId = requestAnimationFrame(renderFrame);
    } else {
      stop();
    }
  }

  function launch() {
    if (!ctx) return;
    stop();
    resize();

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    canvas.classList.add('active');
    running = true;
    elapsedTotal = 0;
    lastTime = performance.now();

    if (reducedMotion) {
      // Versão suave para quem prefere movimento reduzido
      spawnTopShower(38);
    } else {
      // Explosão festiva lateral + chuva de confetes do topo + 2ª onda
      spawnSideCannons(42);
      spawnTopShower(72);
      secondWaveTimer = window.setTimeout(() => {
        if (!running) return;
        spawnSideCannons(28);
        spawnTopShower(48);
      }, 850);
    }

    frameId = requestAnimationFrame(renderFrame);
  }

  function stop() {
    running = false;
    particles = [];
    if (frameId) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
    if (secondWaveTimer) {
      clearTimeout(secondWaveTimer);
      secondWaveTimer = 0;
    }
    canvas.classList.remove('active');
    if (ctx) ctx.clearRect(0, 0, width, height);
  }

  window.addEventListener('resize', () => {
    if (running) resize();
  });

  return { launch, stop };
}
