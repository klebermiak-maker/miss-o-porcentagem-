/**
 * ControlRoom3D — Cenário 3D Hardened (Three.js via CDN) com compatibilidade Chromebook
 * Correções implementadas:
 * 1. Inicialização progressiva de WebGL (powerPreference: 'default', fallback sem antialias)
 * 2. Sem probe destrutivo extra de contexto que causava perda de WebGL em Chromebooks
 * 3. Remoção do pass pesado `transmission` em MeshPhysicalMaterial (reduz VRAM drasticamente)
 * 4. Polyfill compatível de roundRect para versões antigas do ChromeOS
 * 5. Limite de pixelRatio (<= 1.5) e anisotropy (<= 4) + descarte de recursos PMREM
 * 6. Fallback automático e imediato para ControlRoom2D em qualquer erro de WebGL ou contextlost
 */

const TANK_NAMES = [
  'Tanque Alfa T-01',
  'Tanque Beta T-02',
  'Tanque Gama T-03',
  'Tanque Delta T-04'
];

const LIQUID_THEMES = {
  classic: {
    id: 'classic',
    low: 0xef4444,
    mid: 0xf59e0b,
    high: 0x10b981,
    stabilized: 0x06b6d4,
    accent: 0x38bdf8,
    foam: 0xe0f8ff,
    bubbleColor: 0xf0f9ff,
    bubbleEmissive: 0xbae6fd,
    emissiveBoost: 0.0,
    consoleHex: null
  },
  'neon-blue': {
    id: 'neon-blue',
    low: 0x0284c7,
    mid: 0x00d4ff,
    high: 0x38f9ff,
    stabilized: 0x67e8f9,
    accent: 0x7dd3fc,
    foam: 0xd8fbff,
    bubbleColor: 0xe0faff,
    bubbleEmissive: 0x38e8ff,
    emissiveBoost: 0.24,
    consoleHex: '#00e5ff'
  },
  'plasma-purple': {
    id: 'plasma-purple',
    low: 0x7e22ce,
    mid: 0xa855f7,
    high: 0xe879f9,
    stabilized: 0xf0abfc,
    accent: 0xf0abfc,
    foam: 0xfce7ff,
    bubbleColor: 0xfaf5ff,
    bubbleEmissive: 0xd946ef,
    emissiveBoost: 0.26,
    consoleHex: '#d946ef'
  },
  'radioactive-green': {
    id: 'radioactive-green',
    low: 0x16a34a,
    mid: 0x4ade80,
    high: 0x39ff14,
    stabilized: 0xa3ff12,
    accent: 0xbef264,
    foam: 0xe9ffd1,
    bubbleColor: 0xf0ffe0,
    bubbleEmissive: 0x4ade80,
    emissiveBoost: 0.26,
    consoleHex: '#39ff14'
  },
  'solar-magma': {
    id: 'solar-magma',
    low: 0xdc2626,
    mid: 0xff6b00,
    high: 0xfacc15,
    stabilized: 0xfde047,
    accent: 0xfdba74,
    foam: 0xfff5d6,
    bubbleColor: 0xfffbeb,
    bubbleEmissive: 0xfb923c,
    emissiveBoost: 0.22,
    consoleHex: '#ff7b00'
  }
};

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

export async function loadThreeModule() {
  try {
    return await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  } catch {
    try {
      return await import('https://unpkg.com/three@0.170.0/build/three.module.js');
    } catch {
      return null;
    }
  }
}

export class ControlRoom3D {
  constructor(THREE, container, audioEngine, onFallbackRequired) {
    this.THREE = THREE;
    this.container = container;
    this.audio = audioEngine;
    this.onFallbackRequired = onFallbackRequired;
    this.mode = '3d';
    this.ready = false;
    this.isDisposed = false;
    this.frameId = 0;
    this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.isSoftwareGl = false;
    this.clock = new THREE.Clock();

    // Reusable math objects (Zero GC in render loop)
    this._colorA = new THREE.Color();
    this._colorRed = new THREE.Color(0xef4444);
    this._colorAmber = new THREE.Color(0xf59e0b);
    this._colorGreen = new THREE.Color(0x10b981);
    this._colorCyan = new THREE.Color(0x06b6d4);
    this._colorGold = new THREE.Color(0xfacc15);
    this._colorPipeIdle = new THREE.Color(0x38bdf8);
    this._dummy = new THREE.Object3D();
    this._lookTarget = new THREE.Vector3(0, 1.05, -1.2);
    this.liquidTheme = 'classic';
    this._themeColors = {};
    Object.keys(LIQUID_THEMES).forEach((key) => {
      const cfg = LIQUID_THEMES[key];
      this._themeColors[key] = {
        low: new THREE.Color(cfg.low),
        mid: new THREE.Color(cfg.mid),
        high: new THREE.Color(cfg.high),
        stabilized: new THREE.Color(cfg.stabilized),
        accent: new THREE.Color(cfg.accent),
        foam: new THREE.Color(cfg.foam),
        bubbleColor: new THREE.Color(cfg.bubbleColor),
        bubbleEmissive: new THREE.Color(cfg.bubbleEmissive)
      };
    });
    this.bubbleMat = null;

    this.tanks = [];
    this.deskButtons = [];
    this.deskKnobs = [];
    this.pipeSegments = [];
    this.activeTankIndex = 0;
    this.pipePulseTimer = 0;
    this.victoryMode = false;
    this.errorFlashTimer = 0;

    this.confettiCount = 100;
    this.confettiData = [];
    this.confettiActive = false;

    this._raycaster = new THREE.Raycaster();
    this._pointer = new THREE.Vector2();
    this._beamStart = new THREE.Vector3();
    this._beamEnd = new THREE.Vector3();
    this._beamDir = new THREE.Vector3();
    this._beamMid = new THREE.Vector3();
    this._beamUp = new THREE.Vector3(0, 1, 0);
    this.interactiveTargets = [];
    this.lastHoverCheck = 0;
    this.laserState = { life: 0, maxLife: 0.28 };

    this._onResize = () => this.onResize();
    this.init();
  }

  createSafeRenderer() {
    const THREE = this.THREE;
    const isChromebook = /CrOS/i.test(navigator.userAgent || '');
    const attempts = [
      { antialias: !isChromebook, powerPreference: 'default', failIfMajorPerformanceCaveat: false, alpha: false },
      { antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: false, alpha: false },
      { antialias: false }
    ];
    for (const opts of attempts) {
      try {
        const renderer = new THREE.WebGLRenderer(opts);
        const gl = renderer.getContext();
        if (gl && !gl.isContextLost()) {
          // Detect software renderer WITHOUT creating a second destructive context
          try {
            const ext = gl.getExtension('WEBGL_debug_renderer_info');
            const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
            const gpu = String(gl.getParameter(param) || '');
            this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
          } catch {
            this.isSoftwareGl = false;
          }
          return renderer;
        }
        renderer.dispose();
      } catch {
        // Try next lighter configuration
      }
    }
    return null;
  }

  init() {
    const THREE = this.THREE;
    try {
      this.renderer = this.createSafeRenderer();
      if (!this.renderer) {
        this.triggerFallback('WebGL indisponível neste navegador');
        return;
      }

      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;
      this.renderer.shadowMap.enabled = !this.isSoftwareGl;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      this.container.querySelectorAll('canvas').forEach((c) => c.remove());
      this.container.prepend(this.renderer.domElement);

      this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        cancelAnimationFrame(this.frameId);
        clearTimeout(this.frameId);
        // Automatically switch to 2D if WebGL context is lost so screen never freezes
        this.triggerFallback('Contexto WebGL perdido — alternando para modo 2D');
      });

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x162947);
      this.scene.fog = new THREE.FogExp2(0x162947, 0.022);

      // Lightweight procedural environment reflections (properly disposed!)
      if (!this.isSoftwareGl) {
        try {
          const pmrem = new THREE.PMREMGenerator(this.renderer);
          const envScene = new THREE.Scene();
          const boxGeo = new THREE.BoxGeometry(1, 1, 1);
          const wallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9, side: THREE.BackSide });
          const roomBox = new THREE.Mesh(boxGeo, wallMat);
          roomBox.scale.set(16, 12, 16);
          envScene.add(roomBox);
          const panelMats = [];
          [
            { pos: [0, 5.5, 0], scale: [10, 0.2, 8], color: 0xffffff, intensity: 2.0 },
            { pos: [-7, 2.5, 2], scale: [0.2, 5, 8], color: 0xbbe6ff, intensity: 1.4 },
            { pos: [7, 2.5, 2], scale: [0.2, 5, 8], color: 0xfff3d6, intensity: 1.4 }
          ].forEach(p => {
            const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(p.color).multiplyScalar(p.intensity) });
            panelMats.push(m);
            const panel = new THREE.Mesh(boxGeo, m);
            panel.position.set(p.pos[0], p.pos[1], p.pos[2]);
            panel.scale.set(p.scale[0], p.scale[1], p.scale[2]);
            envScene.add(panel);
          });
          this.envRT = pmrem.fromScene(envScene, 0.04);
          this.scene.environment = this.envRT.texture;
          boxGeo.dispose();
          wallMat.dispose();
          panelMats.forEach(m => m.dispose());
          pmrem.dispose();
        } catch {
          // Proceed gracefully without PMREM
        }
      }

      this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 80);
      this.baseCameraPos = new THREE.Vector3(0, 4.35, 9.6);
      this.camera.position.copy(this.baseCameraPos);
      this.camera.lookAt(this._lookTarget);

      this.setupLighting();
      this.buildControlRoom();
      this.buildWorkbench();
      this.buildEnergyTanks();
      this.buildPipeNetwork();
      this.buildConfettiSystem();
      this.buildLaserSystem();
      this.setupPointerInteraction();

      // Test-render one frame immediately to catch shader errors early
      this.renderer.render(this.scene, this.camera);

      window.addEventListener('resize', this._onResize);
      this.ready = true;
      this.startLoop();
    } catch (err) {
      this.triggerFallback(err?.message || 'Erro ao iniciar WebGL');
    }
  }

  triggerFallback(reason) {
    if (this.isDisposed) return;
    this.dispose();
    if (typeof this.onFallbackRequired === 'function') {
      this.onFallbackRequired(reason);
    }
  }

  getSafeAnisotropy() {
    try {
      return Math.min(4, this.renderer.capabilities.getMaxAnisotropy() || 1);
    } catch {
      return 1;
    }
  }

  setupLighting() {
    const THREE = this.THREE;
    const hemi = new THREE.HemisphereLight(0xbbe1ff, 0x334b6e, 0.95);
    hemi.position.set(0, 12, 0);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4df, 1.35);
    keyLight.position.set(5.5, 10.5, 6.5);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 512;
    keyLight.shadow.mapSize.height = 512;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -8.5;
    keyLight.shadow.camera.right = 8.5;
    keyLight.shadow.camera.top = 7.5;
    keyLight.shadow.camera.bottom = -6.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.55);
    fillLight.position.set(-7, 5, 4);
    this.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.48);
    rimLight.position.set(0, 6.5, -8);
    this.scene.add(rimLight);
  }

  createFloorTexture() {
    const THREE = this.THREE;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#c8d8ea';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#d5e3f2';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);
    ctx.strokeStyle = '#9bb2cb';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 126, 126);
    ctx.strokeRect(129, 1, 126, 126);
    ctx.strokeRect(1, 129, 126, 126);
    ctx.strokeRect(129, 129, 126, 126);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(9, 7);
    tex.anisotropy = this.getSafeAnisotropy();
    return tex;
  }

  createContactShadowTexture() {
    const THREE = this.THREE;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
    grad.addColorStop(0, 'rgba(10, 20, 40, 0.55)');
    grad.addColorStop(0.65, 'rgba(10, 20, 40, 0.22)');
    grad.addColorStop(1, 'rgba(10, 20, 40, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  createWallBoardTexture() {
    const THREE = this.THREE;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0f213d';
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 2;
    for (let x = 32; x < 512; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
    }
    for (let y = 32; y < 256; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
    }

    const bars = [
      { label: '10%', h: 24, color: '#ef4444' },
      { label: '25%', h: 52, color: '#f97316' },
      { label: '50%', h: 96, color: '#facc15' },
      { label: '75%', h: 138, color: '#10b981' },
      { label: '100%', h: 175, color: '#06b6d4' }
    ];
    bars.forEach((b, i) => {
      const bx = 56 + i * 86;
      ctx.fillStyle = b.color;
      drawRoundedRect(ctx, bx, 210 - b.h, 52, b.h, 8);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 20px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.label, bx + 26, 238);
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.getSafeAnisotropy();
    return tex;
  }

  buildControlRoom() {
    const THREE = this.THREE;
    const roomGroup = new THREE.Group();

    const floorMat = new THREE.MeshStandardMaterial({
      map: this.createFloorTexture(),
      roughness: 0.65,
      metalness: 0.08
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    roomGroup.add(floor);

    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(2.5, 2.7, 0.08, 24),
      new THREE.MeshStandardMaterial({ color: 0x334e73, roughness: 0.55, metalness: 0.25 })
    );
    platform.position.set(0, 0.04, 0.35);
    platform.receiveShadow = true;
    roomGroup.add(platform);

    const trimRing = new THREE.Mesh(
      new THREE.RingGeometry(2.52, 2.68, 32),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    trimRing.rotation.x = -Math.PI / 2;
    trimRing.position.set(0, 0.085, 0.35);
    roomGroup.add(trimRing);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e365c, roughness: 0.72, metalness: 0.14 });
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x3b5984, roughness: 0.38, metalness: 0.45 });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(18, 7.2, 0.4), wallMat);
    backWall.position.set(0, 3.6, -4.6);
    backWall.receiveShadow = true;
    roomGroup.add(backWall);

    const backStripe = new THREE.Mesh(
      new THREE.BoxGeometry(17.6, 0.26, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.1 })
    );
    backStripe.position.set(0, 0.35, -4.58);
    roomGroup.add(backStripe);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7.2, 13), wallMat);
    leftWall.position.set(-7.6, 3.6, 0.5);
    leftWall.rotation.y = 0.18;
    roomGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7.2, 13), wallMat);
    rightWall.position.set(7.6, 3.6, 0.5);
    rightWall.rotation.y = -0.18;
    roomGroup.add(rightWall);

    [-6.2, -3.1, 3.1, 6.2].forEach(x => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 7.0, 0.55), ribMat);
      pillar.position.set(x, 3.5, -4.35);
      pillar.castShadow = true;
      roomGroup.add(pillar);
    });

    const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.35, 0.18), ribMat);
    boardFrame.position.set(0, 4.35, -4.32);
    roomGroup.add(boardFrame);

    const boardScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(4.25, 2.02),
      new THREE.MeshBasicMaterial({ map: this.createWallBoardTexture() })
    );
    boardScreen.position.set(0, 4.35, -4.21);
    roomGroup.add(boardScreen);

    for (let z = -3.6; z <= 3.6; z += 2.4) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(16, 0.32, 0.36), ribMat);
      beam.position.set(0, 6.65, z);
      roomGroup.add(beam);
    }

    const skylightMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe, emissive: 0xbae6fd, emissiveIntensity: 0.75, roughness: 0.3
    });
    [-3.2, 0, 3.2].forEach(x => {
      const lightPanel = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 3.4), skylightMat);
      lightPanel.position.set(x, 6.82, -1.2);
      roomGroup.add(lightPanel);
    });

    this.scene.add(roomGroup);
  }

  createConsoleDisplayTexture(title, percent, statusColor) {
    const THREE = this.THREE;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    this.drawConsoleDisplay(ctx, title, percent, statusColor);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.getSafeAnisotropy();
    return { canvas, ctx, tex };
  }

  drawConsoleDisplay(ctx, title, percent, statusColor) {
    ctx.fillStyle = '#09192f';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = statusColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 236);
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 26px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 54);

    const cx = 256, cy = 175, r = 74;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI, 0, false);
    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.stroke();

    const p = Math.max(0, Math.min(100, percent));
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI, Math.PI + (Math.PI * p) / 100, false);
    ctx.strokeStyle = statusColor;
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px Outfit, sans-serif';
    ctx.fillText(`${Math.round(p)}%`, cx, cy - 2);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 20px JetBrains Mono, monospace';
    ctx.fillText('CALIBRAÇÃO EM TEMPO REAL', cx, 224);
  }

  createSideScopeTexture(isLeft) {
    const THREE = this.THREE;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#09192f';
    ctx.fillRect(0, 0, 256, 192);
    ctx.strokeStyle = isLeft ? '#38bdf8' : '#10b981';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 240, 176);

    if (isLeft) {
      ctx.beginPath();
      for (let x = 22; x <= 234; x += 6) {
        const y = 96 + Math.sin(x * 0.08) * 34;
        if (x === 22) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.stroke();
    } else {
      [40, 88, 136, 184].forEach((bx, idx) => {
        const bh = 44 + idx * 24;
        ctx.fillStyle = idx < 2 ? '#facc15' : '#10b981';
        ctx.fillRect(bx, 160 - bh, 28, bh);
      });
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  buildWorkbench() {
    const THREE = this.THREE;
    const desk = new THREE.Group();
    desk.position.set(0, 0.08, 0.35);

    const hullMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.42, metalness: 0.18 });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.65 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.15 });

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 2.2),
      new THREE.MeshBasicMaterial({ map: this.createContactShadowTexture(), transparent: true, depthWrite: false, opacity: 0.55 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.015;
    desk.add(shadowPlane);

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 1.15), darkMetalMat);
    leftLeg.position.set(-1.35, 0.475, 0);
    leftLeg.castShadow = true;
    desk.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 1.15), darkMetalMat);
    rightLeg.position.set(1.35, 0.475, 0);
    rightLeg.castShadow = true;
    desk.add(rightLeg);

    const centerCore = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.85, 0.85), hullMat);
    centerCore.position.set(0, 0.46, -0.05);
    desk.add(centerCore);

    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.18, 1.38), trimMat);
    counterTop.position.set(0, 0.98, 0.05);
    desk.add(counterTop);

    const slopedDeck = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.16, 0.72), darkMetalMat);
    slopedDeck.position.set(0, 1.12, 0.24);
    slopedDeck.rotation.x = 0.22;
    desk.add(slopedDeck);

    const monitorHood = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.96, 0.28), hullMat);
    monitorHood.position.set(0, 1.54, -0.34);
    monitorHood.rotation.x = -0.18;
    desk.add(monitorHood);

    this.mainDisplay = this.createConsoleDisplayTexture('TANQUE ALFA T-01', 0, '#38bdf8');
    const mainScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 0.78),
      new THREE.MeshBasicMaterial({ map: this.mainDisplay.tex })
    );
    mainScreen.position.set(0, 1.54, -0.19);
    mainScreen.rotation.x = -0.18;
    desk.add(mainScreen);

    const leftHood = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.68, 0.22), darkMetalMat);
    leftHood.position.set(-1.3, 1.44, -0.22);
    leftHood.rotation.set(-0.18, 0.32, 0);
    desk.add(leftHood);

    const leftScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.78, 0.56),
      new THREE.MeshBasicMaterial({ map: this.createSideScopeTexture(true) })
    );
    leftScreen.position.set(-1.26, 1.44, -0.10);
    leftScreen.rotation.set(-0.18, 0.32, 0);
    desk.add(leftScreen);

    const rightHood = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.68, 0.22), darkMetalMat);
    rightHood.position.set(1.3, 1.44, -0.22);
    rightHood.rotation.set(-0.18, -0.32, 0);
    desk.add(rightHood);

    const rightScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.78, 0.56),
      new THREE.MeshBasicMaterial({ map: this.createSideScopeTexture(false) })
    );
    rightScreen.position.set(1.26, 1.44, -0.10);
    rightScreen.rotation.set(-0.18, -0.32, 0);
    desk.add(rightScreen);

    const btnColors = [0xef4444, 0xf97316, 0xfacc15, 0x10b981, 0x06b6d4, 0x3b82f6];
    const bezelGeo = new THREE.CylinderGeometry(0.12, 0.14, 0.05, 14);
    const capGeo = new THREE.CylinderGeometry(0.095, 0.105, 0.09, 14);

    btnColors.forEach((col, i) => {
      const btnGroup = new THREE.Group();
      btnGroup.position.set(-1.0 + i * 0.4, 1.22, 0.25);
      btnGroup.rotation.x = 0.22;

      btnGroup.add(new THREE.Mesh(bezelGeo, trimMat));
      const capMat = new THREE.MeshStandardMaterial({
        color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.1
      });
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = 0.05;
      cap.userData = { kind: 'deskButton', buttonIndex: i, color: col };
      btnGroup.add(cap);
      this.interactiveTargets.push(cap);

      desk.add(btnGroup);
      this.deskButtons.push({ cap, baseY: 0.05, press: 0, mat: capMat, color: col });
    });

    [-1.38, 1.38].forEach((kx) => {
      const dialGroup = new THREE.Group();
      dialGroup.position.set(kx, 1.21, 0.28);
      dialGroup.rotation.x = 0.22;
      dialGroup.add(new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 0.12, 14),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.2 })
      ));
      const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.14), darkMetalMat);
      pointer.position.set(0, 0.07, -0.04);
      dialGroup.add(pointer);
      desk.add(dialGroup);
      this.deskKnobs.push(dialGroup);
    });

    this.scene.add(desk);
  }

  createTankPlaqueTexture(code, percentText, accentHex) {
    const THREE = this.THREE;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    this.drawTankPlaque(ctx, code, percentText, accentHex);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.getSafeAnisotropy();
    return { canvas, ctx, tex };
  }

  drawTankPlaque(ctx, code, percentText, accentHex) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 26px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(code, 128, 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px Outfit, sans-serif';
    ctx.fillText(percentText, 128, 102);
  }

  buildEnergyTanks() {
    const THREE = this.THREE;
    const positions = [
      { x: -4.45, z: -0.55, rotY: 0.32, code: 'T-01' },
      { x: -2.45, z: -2.15, rotY: 0.16, code: 'T-02' },
      { x:  2.45, z: -2.15, rotY: -0.16, code: 'T-03' },
      { x:  4.45, z: -0.55, rotY: -0.32, code: 'T-04' }
    ];

    const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.58 });
    const flangeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.45 });
    const strutMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.72 });
    // Lightweight glossy glass (NO heavy multi-pass transmission target for Chromebook stability!)
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xdff6ff,
      roughness: 0.12,
      metalness: 0.18,
      transparent: true,
      opacity: 0.30,
      depthWrite: false
    });
    const shadowTex = this.createContactShadowTexture();
    const waveSurfaceGeo = this.createRadialWaveDiscGeometry(0.722, 6, 32);
    const bubbleGeo = new THREE.IcosahedronGeometry(0.048, 1);
    const bubbleMat = new THREE.MeshStandardMaterial({
      color: 0xf0f9ff,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.42,
      roughness: 0.06,
      metalness: 0.16,
      transparent: true,
      opacity: 0.78,
      depthWrite: false
    });
    bubbleMat.customProgramCacheKey = () => 'energy-tank-bubble-v1';
    bubbleMat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
        #include <emissivemap_fragment>
        vec3 bViewDir = normalize(vViewPosition);
        float bFresnel = pow(1.0 - clamp(abs(dot(normalize(normal), bViewDir)), 0.0, 1.0), 2.2);
        totalEmissiveRadiance += mix(emissive, vec3(1.0), 0.35) * (0.22 + bFresnel * 0.95);
        `
      );
    };
    this.bubbleMat = bubbleMat;

    positions.forEach((cfg, idx) => {
      const group = new THREE.Group();
      group.position.set(cfg.x, 0, cfg.z);
      group.rotation.y = cfg.rotY;

      const contact = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 2.5),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 })
      );
      contact.rotation.x = -Math.PI / 2;
      contact.position.y = 0.02;
      group.add(contact);

      const activeRingMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8, transparent: true, opacity: 0.0, side: THREE.DoubleSide
      });
      const activeRing = new THREE.Mesh(new THREE.RingGeometry(1.02, 1.24, 28), activeRingMat);
      activeRing.rotation.x = -Math.PI / 2;
      activeRing.position.y = 0.03;
      group.add(activeRing);

      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.06, 0.46, 8), baseMat);
      plinth.position.y = 0.23;
      plinth.castShadow = true;
      group.add(plinth);

      const lowerFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.96, 0.14, 20), flangeMat);
      lowerFlange.position.y = 0.52;
      group.add(lowerFlange);

      const maxLiquidHeight = 2.64;
      // Subdivided cylinder so vertex waves deform the liquid surface smoothly
      const liquidGeo = new THREE.CylinderGeometry(0.72, 0.72, 1.0, 28, 12, false);
      liquidGeo.translate(0, 0.5, 0);

      const liquidUniforms = {
        uTime: { value: 0 },
        uSlosh: { value: 0 },
        uTurbulence: { value: 0 },
        uFillRate: { value: 0 },
        uFillHeight: { value: 0.4 },
        uPour: { value: 0 },
        uFlowDir: { value: 1 },
        uFoamTint: { value: new THREE.Color(LIQUID_THEMES.classic.foam) }
      };

      const liquidMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 0.52,
        roughness: 0.16,
        metalness: 0.08,
        transparent: true,
        opacity: 0.92
      });
      liquidMat.customProgramCacheKey = () => 'energy-tank-liquid-v3';
      liquidMat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = liquidUniforms.uTime;
        shader.uniforms.uSlosh = liquidUniforms.uSlosh;
        shader.uniforms.uTurbulence = liquidUniforms.uTurbulence;
        shader.uniforms.uFillRate = liquidUniforms.uFillRate;
        shader.uniforms.uFillHeight = liquidUniforms.uFillHeight;
        shader.uniforms.uPour = liquidUniforms.uPour;
        shader.uniforms.uFlowDir = liquidUniforms.uFlowDir;
        shader.uniforms.uFoamTint = liquidUniforms.uFoamTint;

        shader.vertexShader = `
          uniform float uTime;
          uniform float uSlosh;
          uniform float uTurbulence;
          uniform float uFillHeight;
          uniform float uPour;
          varying float vLiquidY;
          varying float vWaveCrest;
          varying vec3 vLiquidPos;
        ` + shader.vertexShader;

        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vLiquidY = position.y;
          vLiquidPos = position;
          float topMask = smoothstep(0.42, 1.0, position.y);
          float radialDist = length(position.xz);
          float w1 = sin(position.x * 4.4 + uTime * 5.2) * cos(position.z * 4.0 - uTime * 4.1);
          float w2 = sin((position.x - position.z) * 5.6 - uTime * 6.8) * 0.55;
          float wTurb = sin(position.x * 9.6 + uTime * 9.2) * cos(position.z * 8.9 - uTime * 8.3) * uTurbulence * 0.55;
          float wPour = cos(radialDist * 16.0 - uTime * 11.5) * exp(-radialDist * 1.4) * uPour * 0.42;
          float waveVal = (w1 + w2) * (0.016 + uSlosh * 0.11) + (wTurb + wPour) * 0.09;
          // Compensate local scale.y so world-space wave height stays natural at every fill level
          transformed.y += (waveVal * topMask) / max(uFillHeight, 0.28);
          vWaveCrest = clamp(waveVal * 6.5 * topMask, -0.5, 1.0);
          `
        );

        shader.fragmentShader = `
          uniform float uTime;
          uniform float uSlosh;
          uniform float uTurbulence;
          uniform float uFillRate;
          uniform float uFlowDir;
          uniform vec3 uFoamTint;
          varying float vLiquidY;
          varying float vWaveCrest;
          varying vec3 vLiquidPos;
        ` + shader.fragmentShader;

        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
          #include <emissivemap_fragment>
          float flowSpeed = (2.4 + abs(uFillRate) * 7.2 + uTurbulence * 3.5) * uFlowDir;
          float band = 0.5 + 0.5 * sin(vLiquidY * 18.0 - uTime * flowSpeed);
          float swirlA = 0.5 + 0.5 * sin(vLiquidPos.x * 8.2 + vLiquidPos.z * 7.1 + vLiquidY * 13.0 - uTime * (4.5 + uTurbulence * 4.5));
          float swirlB = 0.5 + 0.5 * cos(vLiquidPos.x * 6.4 - vLiquidPos.z * 8.8 - vLiquidY * 11.0 + uTime * 5.8);
          float churn = pow(swirlA * swirlB, 2.0) * (0.08 + uTurbulence * 0.58);
          float caustic = pow(band, 3.0) * (0.14 + uSlosh * 0.34);
          float topFoam = smoothstep(0.80, 1.0, vLiquidY) * (0.26 + uSlosh * 0.32 + uTurbulence * 0.38 + max(0.0, vWaveCrest) * 0.28);
          totalEmissiveRadiance += diffuseColor.rgb * (caustic + churn) + mix(diffuseColor.rgb, uFoamTint, 0.48) * topFoam;
          `
        );
      };

      const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
      liquidMesh.position.y = 0.58;
      liquidMesh.scale.y = 0.02;
      group.add(liquidMesh);

      // Subdivided 3D radial wave turbulence surface + expanding concentric splash ripples
      const meniscusGroup = new THREE.Group();
      meniscusGroup.position.y = 0.62;
      const meniscusMat = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.48,
        roughness: 0.08,
        metalness: 0.12,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      meniscusMat.customProgramCacheKey = () => 'energy-tank-wave-surface-v2';
      meniscusMat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = liquidUniforms.uTime;
        shader.uniforms.uSlosh = liquidUniforms.uSlosh;
        shader.uniforms.uTurbulence = liquidUniforms.uTurbulence;
        shader.uniforms.uPour = liquidUniforms.uPour;
        shader.uniforms.uFlowDir = liquidUniforms.uFlowDir;
        shader.uniforms.uFoamTint = liquidUniforms.uFoamTint;

        shader.vertexShader = `
          uniform float uTime;
          uniform float uSlosh;
          uniform float uTurbulence;
          uniform float uPour;
          uniform float uFlowDir;
          varying float vWaveH;
          varying float vRadial;
        ` + shader.vertexShader;

        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          float r = length(position.xz);
          float rNorm = clamp(r / 0.722, 0.0, 1.0);
          vRadial = rNorm;
          float wallDamp = 1.0 - smoothstep(0.84, 1.0, rNorm) * 0.46;
          float sw1 = sin(position.x * 4.8 + uTime * 5.4) * cos(position.z * 4.4 - uTime * 4.6);
          float sw2 = sin((position.x - position.z) * 6.4 - uTime * 7.2) * 0.55;
          float chop1 = sin(position.x * 9.8 + uTime * 8.6) * cos(position.z * 9.2 - uTime * 7.9);
          float chop2 = sin((position.x + position.z) * 12.6 - uTime * 11.2) * 0.55;
          float radialWave = sin(r * 24.0 - uTime * 12.8 * uFlowDir) * exp(-r * 1.45) * (0.01 + uPour * 0.055 + uTurbulence * 0.042);
          float sloshH = (sw1 + sw2) * (0.012 + uSlosh * 0.068);
          float turbH = (chop1 + chop2) * (0.004 + uTurbulence * 0.048);
          float totalWave = (sloshH + turbH + radialWave) * wallDamp;
          transformed.y += totalWave;
          vWaveH = totalWave;
          `
        );

        shader.fragmentShader = `
          uniform float uTurbulence;
          uniform float uPour;
          uniform vec3 uFoamTint;
          varying float vWaveH;
          varying float vRadial;
        ` + shader.fragmentShader;

        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
          #include <emissivemap_fragment>
          float crestFoam = smoothstep(0.012, 0.068, vWaveH) * (0.35 + uTurbulence * 0.85);
          float jetFoam = exp(-vRadial * 3.8) * (uPour * 0.92 + uTurbulence * 0.42);
          float wallMeniscus = smoothstep(0.80, 1.0, vRadial) * (0.42 + uTurbulence * 0.25);
          totalEmissiveRadiance += uFoamTint * (crestFoam + jetFoam + wallMeniscus);
          `
        );
      };

      const meniscusDisc = new THREE.Mesh(waveSurfaceGeo, meniscusMat);
      meniscusDisc.renderOrder = 3;
      meniscusGroup.add(meniscusDisc);

      const rippleRingMat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false
      });
      const rippleRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.30, 24), rippleRingMat);
      rippleRing.rotation.x = -Math.PI / 2;
      rippleRing.position.y = 0.032;
      meniscusGroup.add(rippleRing);

      const rippleRing2Mat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false
      });
      const rippleRing2 = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.46, 24), rippleRing2Mat);
      rippleRing2.rotation.x = -Math.PI / 2;
      rippleRing2.position.y = 0.036;
      meniscusGroup.add(rippleRing2);
      group.add(meniscusGroup);

      // Dynamic pouring fluid stream from top injector nozzle down to the liquid surface
      const pourGeo = new THREE.CylinderGeometry(0.048, 0.088, 1.0, 12);
      pourGeo.translate(0, -0.5, 0); // anchored at top nozzle, extends downward via scale.y
      const pourMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending
      });
      const pourStream = new THREE.Mesh(pourGeo, pourMat);
      pourStream.position.y = 3.28;
      pourStream.visible = false;
      group.add(pourStream);

      // GPU-instanced bubble & surface splash droplet particle system (48 particles per tank)
      // 0..13: continuous ambient rising bubbles
      // 14..35: turbulent burst bubbles triggered on level changes (plunge-and-rise on fill, vortex on drain)
      // 36..47: ballistic surface splash droplets during active pouring / turbulence
      const bubbleCount = 48;
      const bubbleInstancedMesh = new THREE.InstancedMesh(bubbleGeo, bubbleMat, bubbleCount);
      bubbleInstancedMesh.frustumCulled = false;
      bubbleInstancedMesh.renderOrder = 4;
      this._dummy.position.set(0, 0, 0);
      this._dummy.scale.setScalar(0);
      this._dummy.updateMatrix();

      const bubbleParticles = [];
      for (let b = 0; b < bubbleCount; b++) {
        bubbleInstancedMesh.setMatrixAt(b, this._dummy.matrix);
        const kind = b < 14 ? 'ambient' : (b < 36 ? 'burst' : 'splash');
        const angle = (b * 2.39996) % (Math.PI * 2);
        const rad = kind === 'ambient' ? 0.14 + ((b * 0.17) % 0.48) : 0.1;
        bubbleParticles.push({
          kind,
          x: Math.cos(angle) * rad,
          y: 0.68 + (b % 14) * 0.12,
          z: Math.sin(angle) * rad,
          vx: 0,
          vy: 0,
          vz: 0,
          angle,
          rad,
          vr: 0,
          angVel: (b % 2 === 0 ? 1 : -1) * (0.9 + (b % 5) * 0.25),
          wobbleFreq: 2.2 + (b % 6) * 0.55,
          wobbleAmp: 0.025 + (b % 4) * 0.012,
          phase: b * 0.73,
          progress: (b % 14) / 14,
          speed: 0.34 + (b % 5) * 0.11,
          baseScale: kind === 'ambient' ? (0.48 + (b % 4) * 0.18) : (kind === 'burst' ? (0.42 + (b % 5) * 0.20) : (0.34 + (b % 3) * 0.14)),
          life: kind === 'ambient' ? 1 : 0,
          maxLife: 1,
          delay: 0,
          buoyancy: 1.4 + (b % 5) * 0.35
        });
      }
      bubbleInstancedMesh.instanceMatrix.needsUpdate = true;
      group.add(bubbleInstancedMesh);

      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 2.74, 24, 1, true), glassMat);
      glass.position.y = 1.95;
      glass.renderOrder = 5;
      glass.userData = { kind: 'energyTank', tankIndex: idx };
      group.add(glass);
      this.interactiveTargets.push(glass);

      // Tick rings at 10%, 25%, 50%, 75%, 100%
      [0.10, 0.25, 0.50, 0.75, 1.0].forEach(frac => {
        const isHalf = frac === 0.5;
        const tick = new THREE.Mesh(
          new THREE.TorusGeometry(0.855, isHalf ? 0.022 : 0.013, 6, 24),
          new THREE.MeshBasicMaterial({ color: isHalf ? 0xfacc15 : 0xe2e8f0, transparent: true, opacity: isHalf ? 0.92 : 0.62 })
        );
        tick.rotation.x = Math.PI / 2;
        tick.position.y = 0.58 + frac * maxLiquidHeight;
        group.add(tick);
      });

      for (let s = 0; s < 4; s++) {
        const ang = (s * Math.PI) / 2 + Math.PI / 4;
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.82, 6), strutMat);
        strut.position.set(Math.cos(ang) * 0.91, 1.95, Math.sin(ang) * 0.91);
        group.add(strut);
      }

      const upperFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.92, 0.16, 20), flangeMat);
      upperFlange.position.y = 3.36;
      group.add(upperFlange);

      const domeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.88, 0.34, 14), baseMat);
      domeCap.position.y = 3.6;
      group.add(domeCap);

      const beaconMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.8, roughness: 0.25
      });
      const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 20), beaconMat);
      beaconRing.rotation.x = Math.PI / 2;
      beaconRing.position.y = 3.62;
      group.add(beaconRing);

      const valveWheel = new THREE.Group();
      valveWheel.position.set(0, 3.6, 0.72);
      valveWheel.add(new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.032, 6, 14),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 })
      ));
      const spoke1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 6), flangeMat);
      const spoke2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 6), flangeMat);
      spoke2.rotation.z = Math.PI / 2;
      valveWheel.add(spoke1, spoke2);
      group.add(valveWheel);

      const plaque = this.createTankPlaqueTexture(cfg.code, '0%', '#38bdf8');
      const plaqueMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.86, 0.43),
        new THREE.MeshBasicMaterial({ map: plaque.tex })
      );
      plaqueMesh.position.set(0, 0.27, 1.03);
      plaqueMesh.rotation.x = -0.14;
      group.add(plaqueMesh);

      this.scene.add(group);
      const initRatio = 0.15 + idx * 0.15;
      this.tanks.push({
        index: idx, code: cfg.code, group,
        position: new THREE.Vector3(cfg.x, 0, cfg.z),
        liquidMesh, liquidMat, liquidUniforms,
        meniscus: meniscusGroup, meniscusMat,
        rippleRing, rippleRingMat, rippleRing2, rippleRing2Mat,
        pourStream, pourMat,
        bubbleInstancedMesh, bubbleParticles, bubbleCount,
        beaconMat, activeRingMat, valveWheel, plaque,
        maxLiquidHeight,
        currentRatio: initRatio,
        targetRatio: initRatio,
        springVel: 0,
        sloshEnergy: 0,
        turbulence: 0,
        flowDir: 1,
        pourIntensity: 0,
        ripplePhase: 0,
        splashEmitTimer: 0,
        stabilized: false, lastDrawnPercent: -1, hitFlash: 0, valveSpinBoost: 0
      });
    });
  }

  createRadialWaveDiscGeometry(radius, radialSegs = 6, angularSegs = 32) {
    const THREE = this.THREE;
    const positions = [0, 0, 0];
    const normals = [0, 1, 0];
    const uvs = [0.5, 0.5];
    const indices = [];

    for (let r = 1; r <= radialSegs; r++) {
      const frac = r / radialSegs;
      const rad = radius * frac;
      for (let a = 0; a < angularSegs; a++) {
        const theta = (a / angularSegs) * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        positions.push(cosT * rad, 0, sinT * rad);
        normals.push(0, 1, 0);
        uvs.push(0.5 + cosT * frac * 0.5, 0.5 + sinT * frac * 0.5);
      }
    }

    // Inner center fan (+Y upward CCW winding)
    for (let a = 0; a < angularSegs; a++) {
      const curr = 1 + a;
      const next = 1 + ((a + 1) % angularSegs);
      indices.push(0, next, curr);
    }

    // Concentric radial rings
    for (let r = 1; r < radialSegs; r++) {
      const ringStart = 1 + (r - 1) * angularSegs;
      const nextRingStart = 1 + r * angularSegs;
      for (let a = 0; a < angularSegs; a++) {
        const nextA = (a + 1) % angularSegs;
        const a0 = ringStart + a;
        const b0 = ringStart + nextA;
        const c0 = nextRingStart + a;
        const d0 = nextRingStart + nextA;
        indices.push(a0, b0, c0);
        indices.push(b0, d0, c0);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  spawnBubbleBurst(tank, delta) {
    if (!tank || !tank.bubbleParticles || this.reducedMotion) return;
    const isFilling = delta >= 0;
    const mag = Math.min(1.0, Math.abs(delta) * 2.2 + 0.25);
    const displayHeight = Math.max(0.18, Math.max(tank.currentRatio, tank.targetRatio) * tank.maxLiquidHeight);
    const surfaceY = 0.58 + displayHeight;

    for (let i = 14; i < 36; i++) {
      const p = tank.bubbleParticles[i];
      const idx = i - 14;
      p.angle = Math.random() * Math.PI * 2;
      p.delay = (idx / 22) * (0.28 + mag * 0.22);
      p.maxLife = 1.15 + Math.random() * 1.15;
      p.life = p.maxLife;
      p.baseScale = (0.38 + Math.random() * 0.62) * (0.85 + mag * 0.35);

      if (isFilling) {
        // Plunge downward from the central pour jet, spread outward, then rise buoyantly
        p.rad = 0.03 + Math.random() * 0.16;
        p.y = Math.max(0.68, surfaceY - 0.04 - Math.random() * Math.min(0.32, displayHeight * 0.35));
        p.vy = -(0.55 + Math.random() * (1.2 + mag * 1.35));
        p.vr = 0.28 + Math.random() * (0.55 + mag * 0.45);
        p.angVel = (Math.random() > 0.5 ? 1 : -1) * (2.4 + Math.random() * 4.2);
        p.buoyancy = 1.85 + Math.random() * 1.45;
      } else {
        // Draining vortex: bubbles whip inward and downward inside the fluid column
        p.rad = 0.24 + Math.random() * 0.40;
        p.y = 0.68 + Math.random() * Math.max(0.12, displayHeight - 0.14);
        p.vy = -(0.35 + Math.random() * (0.75 + mag * 0.7));
        p.vr = -(0.22 + Math.random() * 0.42);
        p.angVel = 5.2 + Math.random() * 4.8;
        p.buoyancy = 0.9 + Math.random() * 0.85;
      }
    }

    // Immediate surface splash burst when filling strongly
    if (isFilling && mag > 0.3) {
      for (let i = 36; i < 44; i++) {
        const s = tank.bubbleParticles[i];
        const ang = Math.random() * Math.PI * 2;
        const speed = 0.35 + Math.random() * (0.65 + mag * 0.45);
        s.x = Math.cos(ang) * (0.04 + Math.random() * 0.12);
        s.z = Math.sin(ang) * (0.04 + Math.random() * 0.12);
        s.y = surfaceY + 0.03;
        s.vx = Math.cos(ang) * speed;
        s.vz = Math.sin(ang) * speed;
        s.vy = 0.95 + Math.random() * (1.15 + mag * 0.85);
        s.baseScale = 0.28 + Math.random() * 0.32;
        s.maxLife = 0.55 + Math.random() * 0.35;
        s.life = s.maxLife;
        s.delay = Math.random() * 0.12;
      }
    }
  }

  buildPipeNetwork() {
    const THREE = this.THREE;
    const pipeMetalMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.7 });

    const addPipeWithNeonRings = (points, isCeiling) => {
      const curve = new THREE.CatmullRomCurve3(points);
      this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, isCeiling ? 0.13 : 0.11, 8, false), pipeMetalMat));
      const ringCount = isCeiling ? 6 : 4;
      const ringGeo = new THREE.TorusGeometry(isCeiling ? 0.165 : 0.145, 0.036, 6, 14);
      for (let i = 1; i < ringCount; i++) {
        const t = i / ringCount;
        const pt = curve.getPointAt(t);
        const tangent = curve.getTangentAt(t);
        const ringMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.65, roughness: 0.2
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.copy(pt);
        ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
        this.scene.add(ring);
        this.pipeSegments.push({ mat: ringMat, phase: t * Math.PI * 2 + (isCeiling ? 1.5 : 0) });
      }
    };

    this.tanks.forEach((tank) => {
      const tx = tank.position.x, tz = tank.position.z;
      addPipeWithNeonRings([
        new THREE.Vector3(tx * 0.25, 0.16, 0.35),
        new THREE.Vector3(tx * 0.62, 0.14, (tz + 0.35) * 0.5),
        new THREE.Vector3(tx, 0.18, tz + 0.85)
      ], false);
      addPipeWithNeonRings([
        new THREE.Vector3(tx, 3.75, tz),
        new THREE.Vector3(tx, 5.55, tz),
        new THREE.Vector3(tx * 0.52, 6.25, tz * 0.72),
        new THREE.Vector3(0, 6.32, -1.25)
      ], true);
    });

    const hubMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9, roughness: 0.2 });
    const ceilingHub = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.11, 10, 24), hubMat);
    ceilingHub.rotation.x = Math.PI / 2;
    ceilingHub.position.set(0, 6.3, -1.25);
    this.scene.add(ceilingHub);
    this.pipeSegments.push({ mat: hubMat, phase: 0 });
  }

  buildConfettiSystem() {
    const THREE = this.THREE;
    const geo = new THREE.BoxGeometry(0.14, 0.08, 0.02);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.1 });
    this.confettiMesh = new THREE.InstancedMesh(geo, mat, this.confettiCount);
    this.confettiMesh.frustumCulled = false;

    const palette = [0xfacc15, 0x10b981, 0x38bdf8, 0xf43f5e, 0xa855f7, 0xfb923c];
    for (let i = 0; i < this.confettiCount; i++) {
      this.confettiMesh.setColorAt(i, new THREE.Color(palette[i % palette.length]));
      this.confettiData.push({
        pos: new THREE.Vector3(0, -10, 0), vel: new THREE.Vector3(),
        rot: new THREE.Euler(), rotVel: new THREE.Vector3(), life: 0
      });
      this._dummy.position.set(0, -10, 0);
      this._dummy.scale.setScalar(0.001);
      this._dummy.updateMatrix();
      this.confettiMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.confettiMesh.instanceColor.needsUpdate = true;
    this.confettiMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.confettiMesh);
  }

  buildLaserSystem() {
    const THREE = this.THREE;
    this.laserGroup = new THREE.Group();
    this.laserGroup.visible = false;
    this.laserCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
    const coreMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.0, 8), this.laserCoreMat);
    this.laserGlowMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const glowMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 1.0, 8), this.laserGlowMat);
    this.laserGroup.add(glowMesh, coreMesh);
    this.scene.add(this.laserGroup);

    this.laserImpactMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
    });
    this.laserImpactRing = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.44, 20), this.laserImpactMat);
    this.laserImpactRing.visible = false;
    this.scene.add(this.laserImpactRing);
  }

  setupPointerInteraction() {
    const canvas = this.renderer.domElement;
    const updatePointerCoords = (event) => {
      const rect = canvas.getBoundingClientRect();
      this._pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      this._pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    canvas.addEventListener('pointermove', (event) => {
      const now = performance.now();
      if (now - this.lastHoverCheck < 55) return;
      this.lastHoverCheck = now;
      updatePointerCoords(event);
      this._raycaster.setFromCamera(this._pointer, this.camera);
      const hits = this._raycaster.intersectObjects(this.interactiveTargets, false);
      canvas.style.cursor = hits.length > 0 ? 'pointer' : 'default';
    });

    canvas.addEventListener('pointerdown', (event) => {
      updatePointerCoords(event);
      this._raycaster.setFromCamera(this._pointer, this.camera);
      const hits = this._raycaster.intersectObjects(this.interactiveTargets, false);
      if (hits.length === 0) return;
      const info = hits[0].object.userData;
      if (!info) return;
      if (info.kind === 'deskButton') {
        this.triggerDeskButtonPress(info.buttonIndex);
        if (this.audio) this.audio.playButtonLaserClick(info.buttonIndex);
        this.fireLaserBeam(this.activeTankIndex, info.color || 0x38bdf8, info.buttonIndex);
      } else if (info.kind === 'energyTank') {
        const tank = this.tanks[info.tankIndex];
        if (tank) {
          if (this.audio) this.audio.playEnergyShot(tank.currentRatio);
          this.triggerDeskButtonPress(info.tankIndex + 1);
          this.fireLaserBeam(info.tankIndex, tank.liquidMat.color.getHex(), info.tankIndex + 1);
        }
      }
    });
  }

  fireLaserBeam(tankIndex, colorHex = 0x38bdf8, fromBtnIndex = -1) {
    const tank = this.tanks[tankIndex % 4];
    if (!tank || !this.laserGroup) return;
    if (fromBtnIndex >= 0 && this.deskButtons[fromBtnIndex % this.deskButtons.length]) {
      const btn = this.deskButtons[fromBtnIndex % this.deskButtons.length];
      btn.cap.getWorldPosition(this._beamStart);
      this._beamStart.y += 0.08;
    } else {
      this._beamStart.set(0, 1.62, 0.05);
    }
    const hitY = 0.72 + Math.max(0.25, tank.currentRatio) * tank.maxLiquidHeight * 0.75;
    this._beamEnd.set(tank.position.x, hitY, tank.position.z);
    this._beamDir.subVectors(this._beamEnd, this._beamStart);
    const dist = this._beamDir.length();
    if (dist < 0.05) return;

    this._beamMid.addVectors(this._beamStart, this._beamEnd).multiplyScalar(0.5);
    this.laserGroup.position.copy(this._beamMid);
    this.laserGroup.quaternion.setFromUnitVectors(this._beamUp, this._beamDir.normalize());
    this.laserGroup.scale.set(1, dist, 1);

    const hexVal = typeof colorHex === 'string' ? parseInt(colorHex.replace('#', ''), 16) : colorHex;
    this.laserGlowMat.color.setHex(hexVal);
    this.laserImpactMat.color.setHex(hexVal);
    this.laserImpactRing.position.copy(this._beamEnd);
    this.laserImpactRing.lookAt(this.camera.position);

    this.laserState.life = this.laserState.maxLife;
    this.laserGroup.visible = true;
    this.laserImpactRing.visible = true;
    tank.hitFlash = 1.0;
    tank.valveSpinBoost = 11.0;
    tank.sloshEnergy = Math.min(1.4, tank.sloshEnergy + 0.28);
    tank.turbulence = Math.min(1.6, tank.turbulence + 0.42);
    this.spawnBubbleBurst(tank, 0.28);
  }

  setTankLevel(tankIndex, ratio, stabilized = false) {
    const tank = this.tanks[tankIndex % 4];
    if (!tank) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    const delta = clamped - tank.targetRatio;
    if (Math.abs(delta) > 0.005) {
      // Excite fluid slosh, 3D wave turbulence, bubble bursts, and pouring stream
      tank.flowDir = delta >= 0 ? 1 : -1;
      tank.sloshEnergy = Math.min(1.5, tank.sloshEnergy + 0.38 + Math.abs(delta) * 1.45);
      tank.turbulence = Math.min(1.65, tank.turbulence + 0.52 + Math.abs(delta) * 1.6);
      tank.ripplePhase = 0.01;
      if (delta > 0) {
        tank.pourIntensity = Math.min(1.0, 0.58 + delta * 1.35);
      }
      tank.valveSpinBoost = Math.min(14, tank.valveSpinBoost + Math.abs(delta) * 18);
      this.spawnBubbleBurst(tank, delta);
    }
    tank.targetRatio = clamped;
    tank.stabilized = stabilized;
    this.updateMainConsoleDisplay(tankIndex % 4, Math.round(tank.targetRatio * 100), stabilized);
  }

  setActiveTank(tankIndex) {
    this.activeTankIndex = tankIndex % 4;
    const tank = this.tanks[this.activeTankIndex];
    if (tank) {
      this.updateMainConsoleDisplay(this.activeTankIndex, Math.round(tank.targetRatio * 100), tank.stabilized);
    }
  }

  resetRoomForNewGame() {
    this.victoryMode = false;
    this.tanks.forEach((tank) => {
      tank.targetRatio = 0.15;
      tank.stabilized = false;
      tank.turbulence = 0;
      tank.sloshEnergy = 0;
      tank.pourIntensity = 0;
      if (tank.bubbleParticles) {
        for (let i = 14; i < tank.bubbleParticles.length; i++) {
          tank.bubbleParticles[i].life = 0;
        }
      }
    });
    this.setActiveTank(0);
  }

  triggerDeskButtonPress(btnIdx = 0) {
    const b = this.deskButtons[btnIdx % this.deskButtons.length];
    if (b) b.press = 1.0;
  }

  triggerSuccessEffect(tankIndex) {
    const idx = tankIndex % 4;
    const tank = this.tanks[idx];
    if (tank) {
      tank.stabilized = true;
      tank.turbulence = Math.min(1.5, tank.turbulence + 0.55);
      this.spawnBubbleBurst(tank, 0.4);
    }
    this.pipePulseTimer = 2.6;
    this.spawnConfettiBurst(idx);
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
        const delta = Math.max(0.25, 1.0 - t.currentRatio);
        t.targetRatio = 1.0;
        t.stabilized = true;
        t.flowDir = 1;
        t.sloshEnergy = Math.min(1.4, t.sloshEnergy + 0.65);
        t.turbulence = Math.min(1.5, t.turbulence + 0.85);
        t.pourIntensity = 0.9;
        this.spawnBubbleBurst(t, delta);
      });
      this.spawnConfettiBurst(-1);
    }
  }

  spawnConfettiBurst(tankIndex) {
    this.confettiActive = true;
    const originX = tankIndex >= 0 && this.tanks[tankIndex] ? this.tanks[tankIndex].position.x * 0.55 : 0;
    for (let i = 0; i < this.confettiCount; i++) {
      const c = this.confettiData[i];
      c.pos.set(originX + (Math.random() - 0.5) * 4.5, 4.2 + Math.random() * 2.0, -1.0 + (Math.random() - 0.5) * 3.0);
      c.vel.set((Math.random() - 0.5) * 3.2, 1.4 + Math.random() * 2.8, (Math.random() - 0.5) * 2.4);
      c.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      c.rotVel.set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
      c.life = 2.4 + Math.random() * 1.4;
    }
  }

  setLiquidTheme(themeId = 'classic', animatePulse = true) {
    const key = LIQUID_THEMES[themeId] ? themeId : 'classic';
    this.liquidTheme = key;
    const palette = this._themeColors[key];

    if (this.bubbleMat && palette) {
      this.bubbleMat.color.copy(palette.bubbleColor);
      this.bubbleMat.emissive.copy(palette.bubbleEmissive);
    }

    this.tanks.forEach((tank) => {
      if (tank.liquidUniforms && tank.liquidUniforms.uFoamTint && palette) {
        tank.liquidUniforms.uFoamTint.value.copy(palette.foam);
      }
      if (tank.rippleRing2Mat && palette) {
        tank.rippleRing2Mat.color.copy(palette.accent);
      }
      tank.lastDrawnPercent = -1;
      if (animatePulse && !this.reducedMotion) {
        tank.sloshEnergy = Math.min(1.3, tank.sloshEnergy + 0.42);
        tank.turbulence = Math.min(1.4, tank.turbulence + 0.58);
        tank.ripplePhase = 0.01;
        this.spawnBubbleBurst(tank, 0.32);
      }
    });

    const active = this.tanks[this.activeTankIndex];
    if (active) {
      this.updateMainConsoleDisplay(this.activeTankIndex, Math.round(active.targetRatio * 100), active.stabilized);
    }
  }

  updateMainConsoleDisplay(tankIndex, percent, stabilized) {
    if (!this.mainDisplay) return;
    const title = TANK_NAMES[tankIndex] ? TANK_NAMES[tankIndex].toUpperCase() : 'CENTRAL';
    const themeCfg = LIQUID_THEMES[this.liquidTheme] || LIQUID_THEMES.classic;
    const color = themeCfg.consoleHex
      ? themeCfg.consoleHex
      : (stabilized || percent >= 75 ? '#10b981' : percent >= 35 ? '#f59e0b' : '#ef4444');
    this.drawConsoleDisplay(this.mainDisplay.ctx, title, percent, color);
    this.mainDisplay.tex.needsUpdate = true;
  }

  getLiquidColor(ratio, stabilized, outColor) {
    if (this.liquidTheme !== 'classic' && this._themeColors[this.liquidTheme]) {
      const p = this._themeColors[this.liquidTheme];
      if (stabilized) {
        outColor.copy(p.high).lerp(p.stabilized, 0.65);
        return outColor;
      }
      if (ratio < 0.5) {
        outColor.copy(p.low).lerp(p.mid, ratio / 0.5);
      } else {
        outColor.copy(p.mid).lerp(p.high, (ratio - 0.5) / 0.5);
      }
      return outColor;
    }

    if (stabilized) {
      outColor.copy(this._colorCyan).lerp(this._colorGreen, 0.45);
      return outColor;
    }
    if (ratio < 0.35) {
      outColor.copy(this._colorRed).lerp(this._colorAmber, (ratio / 0.35) * 0.45);
    } else if (ratio < 0.75) {
      outColor.copy(this._colorAmber).lerp(this._colorGreen, ((ratio - 0.35) / 0.4) * 0.55);
    } else {
      outColor.copy(this._colorGreen).lerp(this._colorCyan, (ratio - 0.75) / 0.25);
    }
    return outColor;
  }

  update(delta, elapsed) {
    const THREE = this.THREE;
    const dt = Math.min(delta, 0.08);

    if (!this.reducedMotion) {
      const targetCamX = Math.sin(elapsed * 0.38) * 0.28;
      const targetCamY = this.baseCameraPos.y + Math.sin(elapsed * 0.55) * 0.1;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 3.0, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 3.0, dt);
      this.camera.lookAt(this._lookTarget);
    }

    this.tanks.forEach((tank, idx) => {
      const prevRatio = tank.currentRatio;

      // Second-order spring-damped fluid kinematics for smooth weight & gentle surface bounce
      if (this.reducedMotion) {
        tank.currentRatio = THREE.MathUtils.damp(tank.currentRatio, tank.targetRatio, 7.0, dt);
        tank.springVel = 0;
        tank.sloshEnergy = 0;
        tank.turbulence = 0;
      } else {
        const stiffness = 34.0;
        const damping = 9.2;
        const force = (tank.targetRatio - tank.currentRatio) * stiffness;
        tank.springVel += (force - tank.springVel * damping) * dt;
        tank.currentRatio = Math.max(0, Math.min(1.02, tank.currentRatio + tank.springVel * dt));
        if (Math.abs(tank.targetRatio - tank.currentRatio) < 0.0008 && Math.abs(tank.springVel) < 0.002) {
          tank.currentRatio = tank.targetRatio;
          tank.springVel = 0;
        }
      }

      const clampedVisualRatio = Math.max(0, Math.min(1.0, tank.currentRatio));
      const vel = (tank.currentRatio - prevRatio) / Math.max(dt, 0.001);
      const absVel = Math.abs(vel);

      // Update fluid slosh energy, wave turbulence, and shader uniforms
      tank.sloshEnergy = Math.max(
        THREE.MathUtils.damp(tank.sloshEnergy, 0, 2.2, dt),
        Math.min(1.35, absVel * 0.98)
      );
      tank.turbulence = Math.max(
        THREE.MathUtils.damp(tank.turbulence, 0, 1.85, dt),
        Math.min(1.5, absVel * 1.18 + tank.pourIntensity * 0.65)
      );

      const displayHeight = Math.max(0.02, clampedVisualRatio * tank.maxLiquidHeight);
      tank.liquidMesh.scale.y = displayHeight;

      const themeCfg = LIQUID_THEMES[this.liquidTheme] || LIQUID_THEMES.classic;
      const themeAccent = (this._themeColors[this.liquidTheme] || this._themeColors.classic).accent;

      // Pouring liquid stream from top nozzle down to surface while filling
      const surfaceY = 0.58 + displayHeight;
      const isActivelyFilling = (tank.targetRatio - tank.currentRatio) > 0.015 || vel > 0.08;
      tank.pourIntensity = THREE.MathUtils.damp(tank.pourIntensity, isActivelyFilling ? 0.95 : 0, isActivelyFilling ? 12 : 7, dt);
      if (tank.pourIntensity > 0.03 && surfaceY < 3.22 && !this.reducedMotion) {
        const streamLen = Math.max(0.05, 3.28 - surfaceY);
        const pulseW = 0.85 + Math.sin(elapsed * 26 + idx) * 0.18;
        tank.pourStream.visible = true;
        tank.pourStream.scale.set(pulseW * tank.pourIntensity, streamLen, pulseW * tank.pourIntensity);
        tank.pourMat.opacity = tank.pourIntensity * 0.76;
        tank.pourMat.color.copy(tank.liquidMat.color).lerp(themeAccent, 0.35);
      } else {
        tank.pourStream.visible = false;
      }

      if (tank.liquidUniforms) {
        tank.liquidUniforms.uTime.value = elapsed + idx * 1.37;
        tank.liquidUniforms.uSlosh.value = this.reducedMotion ? 0 : tank.sloshEnergy;
        tank.liquidUniforms.uTurbulence.value = this.reducedMotion ? 0 : tank.turbulence;
        tank.liquidUniforms.uFillRate.value = Math.max(-1.8, Math.min(2.2, vel));
        tank.liquidUniforms.uFillHeight.value = displayHeight;
        tank.liquidUniforms.uPour.value = this.reducedMotion ? 0 : tank.pourIntensity;
        tank.liquidUniforms.uFlowDir.value = tank.flowDir;
      }

      // Dynamic floating 3D wave surface with subtle slosh tilt & expanding splash ripples
      tank.meniscus.position.y = surfaceY;
      tank.meniscus.visible = clampedVisualRatio > 0.012;
      if (!this.reducedMotion) {
        const tiltAmp = 0.014 + tank.sloshEnergy * 0.082 + tank.turbulence * 0.032;
        tank.meniscus.rotation.x = Math.sin(elapsed * 5.2 + idx) * tiltAmp;
        tank.meniscus.rotation.z = Math.cos(elapsed * 4.4 + idx * 1.7) * tiltAmp;
      }

      if ((tank.sloshEnergy > 0.06 || tank.turbulence > 0.12) && clampedVisualRatio > 0.02 && !this.reducedMotion) {
        const rippleRate = 1.9 + tank.sloshEnergy * 1.5 + tank.turbulence * 1.1;
        tank.ripplePhase = (tank.ripplePhase + dt * rippleRate) % 1.0;
        const r1 = 0.35 + tank.ripplePhase * 1.7;
        const r2 = 0.35 + ((tank.ripplePhase + 0.5) % 1.0) * 1.5;
        const rippleStrength = Math.min(1.0, tank.sloshEnergy * 0.72 + tank.turbulence * 0.45);
        tank.rippleRing.scale.setScalar(Math.min(2.15, r1));
        tank.rippleRingMat.opacity = (1 - tank.ripplePhase) * rippleStrength * 0.82;
        tank.rippleRing2.scale.setScalar(Math.min(1.7, r2));
        tank.rippleRing2Mat.opacity = (1 - ((tank.ripplePhase + 0.5) % 1.0)) * rippleStrength * 0.62;
      } else {
        tank.rippleRingMat.opacity = THREE.MathUtils.damp(tank.rippleRingMat.opacity, 0, 8, dt);
        tank.rippleRing2Mat.opacity = THREE.MathUtils.damp(tank.rippleRing2Mat.opacity, 0, 8, dt);
      }

      if (absVel > 0.02) tank.valveWheel.rotation.z -= vel * dt * 16;
      if (tank.valveSpinBoost > 0.05) {
        tank.valveWheel.rotation.z -= tank.valveSpinBoost * dt;
        tank.valveSpinBoost = THREE.MathUtils.damp(tank.valveSpinBoost, 0, 5.5, dt);
      }
      if (tank.hitFlash > 0.005) tank.hitFlash = THREE.MathUtils.damp(tank.hitFlash, 0, 7.5, dt);

      this.getLiquidColor(clampedVisualRatio, tank.stabilized, this._colorA);
      if (this.errorFlashTimer > 0 && idx === this.activeTankIndex) {
        this._colorA.lerp(this._colorAmber, 0.65);
      }
      tank.liquidMat.color.lerp(this._colorA, Math.min(1, dt * 8));
      tank.liquidMat.emissive.copy(tank.liquidMat.color);
      tank.liquidMat.emissiveIntensity = 0.52 + themeCfg.emissiveBoost + tank.hitFlash * 1.15 + tank.sloshEnergy * 0.22 + tank.turbulence * 0.14;
      tank.meniscusMat.color.copy(tank.liquidMat.color).lerp(themeAccent, 0.42);
      tank.meniscusMat.emissive.copy(tank.liquidMat.color);
      tank.meniscusMat.emissiveIntensity = 0.42 + themeCfg.emissiveBoost * 0.8 + tank.turbulence * 0.36;
      tank.beaconMat.color.copy(tank.liquidMat.color);
      tank.beaconMat.emissive.copy(tank.liquidMat.color);
      tank.beaconMat.emissiveIntensity = 0.8 + themeCfg.emissiveBoost * 0.6 + tank.hitFlash * 1.4;

      const targetRingOp = idx === this.activeTankIndex && !this.victoryMode ? 0.78 + Math.sin(elapsed * 4) * 0.16 : (this.victoryMode ? 0.65 : 0.0);
      tank.activeRingMat.opacity = THREE.MathUtils.damp(tank.activeRingMat.opacity, targetRingOp, 7, dt);
      tank.activeRingMat.color.copy(this.victoryMode ? this._colorGold : tank.liquidMat.color);

      // Update GPU-instanced bubble & surface splash particle simulation (zero per-frame GC)
      const bMesh = tank.bubbleInstancedMesh;
      const particles = tank.bubbleParticles;
      const minY = 0.64;
      const maxSubmergedY = Math.max(minY + 0.04, surfaceY - 0.03);
      const fluidSpan = Math.max(0.06, maxSubmergedY - minY);
      const showLiquidParticles = clampedVisualRatio > 0.035;

      // Emit continuous surface splash droplets during active pouring or strong turbulence
      if (!this.reducedMotion && showLiquidParticles && (tank.pourIntensity > 0.16 || tank.turbulence > 0.48)) {
        tank.splashEmitTimer -= dt;
        if (tank.splashEmitTimer <= 0) {
          tank.splashEmitTimer = 0.045 + Math.random() * 0.045;
          for (let sIdx = 36; sIdx < tank.bubbleCount; sIdx++) {
            const sp = particles[sIdx];
            if (sp.life <= 0) {
              const ang = Math.random() * Math.PI * 2;
              const spd = 0.32 + Math.random() * (0.58 + tank.turbulence * 0.38);
              sp.x = Math.cos(ang) * (0.04 + Math.random() * 0.11);
              sp.z = Math.sin(ang) * (0.04 + Math.random() * 0.11);
              sp.y = surfaceY + 0.025;
              sp.vx = Math.cos(ang) * spd;
              sp.vz = Math.sin(ang) * spd;
              sp.vy = 0.85 + Math.random() * (1.1 + tank.pourIntensity * 0.85 + tank.turbulence * 0.45);
              sp.baseScale = 0.24 + Math.random() * 0.28;
              sp.maxLife = 0.48 + Math.random() * 0.34;
              sp.life = sp.maxLife;
              sp.delay = 0;
              break;
            }
          }
        }
      }

      const turbBoost = 1.0 + tank.sloshEnergy * 1.9 + tank.turbulence * 1.65 + Math.max(0, vel) * 1.3;
      for (let i = 0; i < tank.bubbleCount; i++) {
        const p = particles[i];
        let visible = false;
        let px = 0, py = 0, pz = 0;
        let sx = 0, sy = 0, sz = 0;

        if (p.kind === 'ambient') {
          if (showLiquidParticles && (!this.reducedMotion || i < 6)) {
            visible = true;
            const rate = this.reducedMotion ? p.speed * 0.45 : p.speed * turbBoost;
            p.progress = (p.progress + dt * rate) % 1.0;
            const swirlSpeed = this.reducedMotion ? 0.25 : (1.1 + tank.turbulence * 2.4) * tank.flowDir;
            p.angle += dt * (p.angVel * 0.45 + swirlSpeed);
            const wobble = this.reducedMotion ? 0 : Math.sin(elapsed * p.wobbleFreq + p.phase) * p.wobbleAmp * (1 + tank.turbulence * 1.2);
            const r = Math.min(0.64, Math.max(0.06, p.rad * (0.86 + Math.sin(p.progress * Math.PI) * 0.24) + wobble));
            px = Math.cos(p.angle) * r;
            pz = Math.sin(p.angle) * r;
            py = minY + p.progress * fluidSpan;
            // Bubbles expand slightly near top & briefly flatten/pop right at the meniscus
            const depthGrow = 0.72 + p.progress * 0.52;
            const popPulse = p.progress > 0.90 ? (1.0 - (p.progress - 0.90) / 0.10) * 1.25 : 1.0;
            const s = p.baseScale * depthGrow * Math.min(1.0, p.progress * 7.0) * popPulse;
            const stretch = this.reducedMotion ? 1.0 : (1.0 + Math.min(0.32, tank.turbulence * 0.16));
            sx = s / Math.sqrt(stretch);
            sy = s * stretch;
            sz = sx;
          }
        } else if (p.kind === 'burst') {
          if (showLiquidParticles && !this.reducedMotion && p.life > 0) {
            if (p.delay > 0) {
              p.delay -= dt;
            } else {
              p.life -= dt;
              // Buoyancy lifts plunged bubbles back up; horizontal drag + angular turbulence swirl
              p.vy += p.buoyancy * dt;
              p.vy *= Math.max(0.0, 1.0 - 1.35 * dt);
              p.vr *= Math.max(0.0, 1.0 - 2.1 * dt);
              p.rad = Math.max(0.04, Math.min(0.65, p.rad + p.vr * dt));
              p.angle += p.angVel * dt * (1.0 + tank.turbulence * 0.65);
              p.y += p.vy * dt;

              // Bounce gently off tank floor, pop cleanly at liquid surface
              if (p.y < minY) {
                p.y = minY;
                p.vy = Math.abs(p.vy) * 0.35 + 0.35;
              }
              if (p.y >= maxSubmergedY) {
                p.y = maxSubmergedY;
                p.life = Math.min(p.life, 0.08);
              }

              if (p.life > 0) {
                visible = true;
                const lifeRatio = p.life / p.maxLife;
                const fadeIn = Math.min(1.0, (1.0 - lifeRatio) * 8.0);
                const fadeOut = Math.min(1.0, lifeRatio * 4.5);
                const wobble = Math.sin(elapsed * (p.wobbleFreq * 1.4) + p.phase) * p.wobbleAmp * 1.6;
                const r = Math.min(0.65, Math.max(0.03, p.rad + wobble));
                px = Math.cos(p.angle) * r;
                pz = Math.sin(p.angle) * r;
                py = p.y;
                const s = p.baseScale * fadeIn * fadeOut * (0.85 + (1.0 - lifeRatio) * 0.35);
                const stretch = 1.0 + Math.min(0.42, Math.abs(p.vy) * 0.18);
                sx = s / Math.sqrt(stretch);
                sy = s * stretch;
                sz = sx;
              }
            }
          }
        } else {
          // Ballistic surface splash droplets
          if (showLiquidParticles && !this.reducedMotion && p.life > 0) {
            if (p.delay > 0) {
              p.delay -= dt;
            } else {
              p.life -= dt;
              p.vy -= 6.8 * dt;
              p.x += p.vx * dt;
              p.z += p.vz * dt;
              p.y += p.vy * dt;
              const distSq = p.x * p.x + p.z * p.z;
              if (distSq > 0.67 * 0.67) {
                const invD = 0.67 / Math.sqrt(distSq);
                p.x *= invD;
                p.z *= invD;
                p.vx *= -0.35;
                p.vz *= -0.35;
              }
              if (p.y < surfaceY - 0.02 || p.y > 3.24) {
                p.life = 0;
              }
              if (p.life > 0) {
                visible = true;
                const fade = Math.min(1.0, (p.life / p.maxLife) * 3.0);
                px = p.x;
                py = p.y;
                pz = p.z;
                const s = p.baseScale * fade;
                const stretch = 1.0 + Math.min(0.55, Math.abs(p.vy) * 0.22);
                sx = s / Math.sqrt(stretch);
                sy = s * stretch;
                sz = sx;
              }
            }
          }
        }

        if (visible) {
          this._dummy.position.set(px, py, pz);
          this._dummy.rotation.set(0, 0, 0);
          this._dummy.scale.set(sx, sy, sz);
        } else {
          this._dummy.position.set(0, -10, 0);
          this._dummy.scale.setScalar(0);
        }
        this._dummy.updateMatrix();
        bMesh.setMatrixAt(i, this._dummy.matrix);
      }
      bMesh.instanceMatrix.needsUpdate = true;

      const pct = Math.round(clampedVisualRatio * 100);
      if (pct !== tank.lastDrawnPercent) {
        tank.lastDrawnPercent = pct;
        const hex = '#' + tank.liquidMat.color.getHexString();
        this.drawTankPlaque(tank.plaque.ctx, tank.code, `${pct}%`, hex);
        tank.plaque.tex.needsUpdate = true;
      }
    });

    this.deskButtons.forEach((btn) => {
      btn.press = THREE.MathUtils.damp(btn.press, 0, 10, dt);
      btn.cap.position.y = btn.baseY - btn.press * 0.042;
      btn.mat.emissiveIntensity = 0.35 + btn.press * 0.9;
    });

    const activeTank = this.tanks[this.activeTankIndex];
    if (activeTank) {
      const dialAngle = -Math.PI * 0.7 + activeTank.currentRatio * Math.PI * 1.4;
      this.deskKnobs.forEach((k) => { k.rotation.y = THREE.MathUtils.damp(k.rotation.y, dialAngle, 6, dt); });
    }

    if (this.pipePulseTimer > 0) this.pipePulseTimer = Math.max(0, this.pipePulseTimer - dt);
    if (this.errorFlashTimer > 0) this.errorFlashTimer = Math.max(0, this.errorFlashTimer - dt);

    const isCelebrating = this.pipePulseTimer > 0 || this.victoryMode;
    this.pipeSegments.forEach((seg) => {
      if (isCelebrating) {
        const wave = 0.5 + 0.5 * Math.sin(elapsed * 9.5 - seg.phase * 2.2);
        this._colorA.copy(this._colorCyan).lerp(this._colorGold, wave);
        seg.mat.color.copy(this._colorA);
        seg.mat.emissive.copy(this._colorA);
        seg.mat.emissiveIntensity = 0.95 + wave * 1.35;
      } else {
        const gentle = 0.5 + 0.5 * Math.sin(elapsed * 2.0 - seg.phase);
        seg.mat.color.copy(this._colorPipeIdle);
        seg.mat.emissive.copy(this._colorPipeIdle);
        seg.mat.emissiveIntensity = 0.35 + gentle * 0.35;
      }
    });

    if (this.confettiActive) {
      let anyAlive = false;
      for (let i = 0; i < this.confettiCount; i++) {
        const c = this.confettiData[i];
        if (c.life > 0) {
          anyAlive = true;
          c.life -= dt;
          c.vel.y -= 5.2 * dt;
          c.pos.addScaledVector(c.vel, dt);
          c.rot.x += c.rotVel.x * dt;
          c.rot.y += c.rotVel.y * dt;
          c.rot.z += c.rotVel.z * dt;
          const scale = Math.min(1, c.life * 2);
          this._dummy.position.copy(c.pos);
          this._dummy.rotation.copy(c.rot);
          this._dummy.scale.setScalar(scale);
          this._dummy.updateMatrix();
          this.confettiMesh.setMatrixAt(i, this._dummy.matrix);
        } else if (this.victoryMode && Math.random() < 0.03) {
          c.pos.set((Math.random() - 0.5) * 9, 5.8 + Math.random(), -1.2 + (Math.random() - 0.5) * 3);
          c.vel.set((Math.random() - 0.5) * 1.4, -0.5, (Math.random() - 0.5) * 1.2);
          c.life = 3.2;
          anyAlive = true;
        } else {
          this._dummy.position.set(0, -10, 0);
          this._dummy.scale.setScalar(0.001);
          this._dummy.updateMatrix();
          this.confettiMesh.setMatrixAt(i, this._dummy.matrix);
        }
      }
      this.confettiMesh.instanceMatrix.needsUpdate = true;
      if (!anyAlive && !this.victoryMode) this.confettiActive = false;
    }

    if (this.laserState.life > 0) {
      this.laserState.life = Math.max(0, this.laserState.life - dt);
      const norm = this.laserState.life / this.laserState.maxLife;
      this.laserCoreMat.opacity = norm;
      this.laserGlowMat.opacity = norm * 0.65;
      const thickness = 0.5 + norm * 0.8;
      this.laserGroup.scale.x = thickness;
      this.laserGroup.scale.z = thickness;
      this.laserImpactRing.scale.setScalar(0.6 + (1 - norm) * 2.1);
      this.laserImpactMat.opacity = norm * 0.85;
      this.laserImpactRing.lookAt(this.camera.position);
      if (this.laserState.life <= 0) {
        this.laserGroup.visible = false;
        this.laserImpactRing.visible = false;
      }
    }
  }

  startLoop() {
    const afterDraw = (cb) => {
      const gl = this.renderer && this.renderer.getContext();
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (this.isDisposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (st === gl.UNSIGNALED) {
            this.frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            this.frameId = window.setTimeout(cb, 80);
          }
        };
        this.frameId = window.setTimeout(poll, 5);
      } else {
        this.frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (this.isDisposed || !this.renderer) return;
      try {
        const delta = this.clock.getDelta();
        const elapsed = this.clock.getElapsedTime();
        this.update(delta, elapsed);
        this.renderer.render(this.scene, this.camera);
        if (this.isSoftwareGl) {
          afterDraw(tick);
        } else {
          this.frameId = requestAnimationFrame(tick);
        }
      } catch (err) {
        this.triggerFallback(err?.message || 'Erro de renderização 3D');
      }
    };
    tick();
  }

  onResize() {
    if (!this.renderer || !this.camera || this.isDisposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  dispose() {
    if (this.isDisposed) return;
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this._onResize);
    try {
      if (this.envRT) this.envRT.dispose();
      if (this.scene) {
        this.scene.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach(m => {
              if (m.map) m.map.dispose();
              m.dispose();
            });
          }
        });
      }
      if (this.renderer) {
        this.renderer.dispose();
        if (this.renderer.domElement && this.renderer.domElement.parentNode === this.container) {
          this.container.removeChild(this.renderer.domElement);
        }
      }
    } catch {}
  }
}
