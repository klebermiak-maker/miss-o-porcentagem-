/**
 * Main Controller — Sala Técnica: Missão Porcentagem (Atualização Completa)
 * Integra:
 * - Banco de 80 questões (40 do 4º Ano + 40 do 5º Ano, 10 fases x 4 questões)
 * - 9 modalidades interativas + simulações visuais SVG + tanques 3D/2D
 * - Cenário 3D WebGL corrigido com fallback automático e suave para Modo 2D
 * - Acessibilidade completa (auto-leitura, repetir, voz, volume SFX, alto contraste, baixa visão)
 * - Persistência real no Firebase Firestore + Relatórios Individual/Turma + Exportação PDF
 */

import { PHASES_4ANO, QUESTIONS_4ANO } from './questions-4ano.js';
import { PHASES_5ANO, QUESTIONS_5ANO } from './questions-5ano.js';
import { createAudioEngine } from './audio.js';
import { ControlRoom2D } from './scene2d.js';
import { ControlRoom3D, loadThreeModule } from './scene3d.js';
import { renderQuestionVisual, renderTankSvg } from './visuals.js';
import {
  createFirebaseDatabase,
  SKILL_LABELS,
  sanitizeStudentName,
  sanitizeClassRoomDisplay,
  normalizeClassRoom
} from './firebase-db.js';
import {
  buildIndividualReportPdfBytes,
  buildClassReportPdfBytes,
  downloadPdfBytes
} from './pdf-export.js';
import { createConfettiCelebration } from './confetti.js';
import {
  TURBO_CONFIG,
  buildTurboMissions,
  evaluateTurboPrecision,
  loadTurboRecord,
  saveTurboRecord
} from './turbo-mode.js';
import { createTutorialController } from './tutorial.js';

const TANK_NAMES = [
  'Tanque Alfa T-01',
  'Tanque Beta T-02',
  'Tanque Gama T-03',
  'Tanque Delta T-04'
];

const MODALITY_LABELS = {
  calibrate: 'Calibrar o Tanque',
  choice: 'Múltipla Escolha',
  true_false: 'Verdadeiro ou Falso',
  drag_drop: 'Arrastar e Soltar',
  complete: 'Completar Valor',
  visual_match: 'Identificar na Imagem',
  chart: 'Interpretar Gráfico',
  compare: 'Comparar Porcentagens',
  shopping: 'Compras e Descontos'
};

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatDuration(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const min = Math.floor(s / 60);
  const rem = s % 60;
  return min > 0 ? `${min}min ${String(rem).padStart(2, '0')}s` : `${rem}s`;
}

function formatDatePtBr(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso || '-');
    return d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  } catch {
    return String(iso || '-');
  }
}

function getHintData(hintCfg) {
  const percent = hintCfg?.percent ?? 50;
  const total = hintCfg?.total ?? null;
  const unit = hintCfg?.unit || '';
  if (percent === 100) {
    return {
      text: total
        ? `Dica: 100% representa o todo (o inteiro). É o valor completo de ${total} ${unit}!`
        : 'Dica: 100% significa o todo completo, sem tirar nenhuma parte!',
      parts: 1, filled: 1, caption: '100% = 1/1 (o inteiro)'
    };
  }
  if (percent === 50) {
    return {
      text: total
        ? `Dica: 50% é sempre a metade! Divida ${total} por 2 partes iguais.`
        : 'Dica: 50% significa exatamente a metade (1 de 2 partes iguais)!',
      parts: 2, filled: 1, caption: '50% = 1/2 (metade)'
    };
  }
  if (percent === 10) {
    return {
      text: total
        ? `Dica: Para achar 10%, divida ${total} por 10 (um truque rápido é cortar o último zero)!`
        : 'Dica: 10% é a décima parte — 1 pedaço quando dividimos o todo em 10 partes iguais!',
      parts: 10, filled: 1, caption: '10% = 1/10 (décima parte)'
    };
  }
  if (percent === 20) {
    return {
      text: total
        ? `Dica: Para achar 20%, encontre 10% de ${total} (divida por 10) e depois dobre o resultado (ou divida por 5)!`
        : 'Dica: 20% equivale a 1/5 (uma de cinco partes iguais), ou o dobro de 10%!',
      parts: 5, filled: 1, caption: '20% = 1/5 (um quinto)'
    };
  }
  if (percent === 25) {
    return {
      text: total
        ? `Dica: Para achar 25%, divida ${total} por 4 partes iguais (a metade da metade)!`
        : 'Dica: 25% é um quarto (1 de 4 partes iguais, ou a metade da metade)!',
      parts: 4, filled: 1, caption: '25% = 1/4 (um quarto)'
    };
  }
  if (percent === 75) {
    return {
      text: total
        ? `Dica: Para achar 75%, divida ${total} por 4 para descobrir 25% e junte 3 dessas partes!`
        : 'Dica: 75% corresponde a 3 de 4 partes iguais (três quartos = 25% + 25% + 25%)!',
      parts: 4, filled: 3, caption: '75% = 3/4 (três quartos)'
    };
  }
  return { text: 'Observe os valores com atenção e divida em partes iguais!', parts: 4, filled: 2, caption: '' };
}

/* =========================================================================
   APP BOOTSTRAP
   ========================================================================= */
(async function initApp() {
  const AudioEngine = createAudioEngine();
  const FirebaseDB = createFirebaseDatabase();
  const ConfettiCelebration = createConfettiCelebration(document.getElementById('confetti-overlay-canvas'));
  const sceneContainer = document.getElementById('scene-container');

  // --- Scene Manager (3D WebGL with Automatic Seamless 2D Fallback + Toggle) ---
  let activeScene = null;
  let threeModuleCache = null;
  let webglAvailable = false;
  let currentVisualMode = '2d'; // upgraded to '3d' once verified

  const elModeBtn = document.getElementById('btn-toggle-scene-mode');
  const elModeLabel = document.getElementById('scene-mode-label');

  function updateSceneModeBadge() {
    if (!elModeBtn || !elModeLabel) return;
    if (currentVisualMode === '3d') {
      elModeLabel.textContent = 'Cenário: 3D';
      elModeBtn.title = 'Alternar para Modo 2D leve (ideal para Chromebooks antigos)';
    } else {
      elModeLabel.textContent = webglAvailable ? 'Cenário: 2D' : 'Modo 2D Ativo';
      elModeBtn.title = webglAvailable
        ? 'Alternar para Cenário 3D (WebGL)'
        : 'Modo 2D interativo ativado automaticamente (WebGL indisponível neste dispositivo)';
    }
  }

  const LIQUID_THEME_STORAGE_KEY = 'sala_tecnica_liquid_theme_v1';
  let currentLiquidTheme = (() => {
    try {
      return localStorage.getItem(LIQUID_THEME_STORAGE_KEY) || 'classic';
    } catch {
      return 'classic';
    }
  })();

  function handleScenePresetSelected(percent) {
    try {
      if (typeof state !== 'undefined' && state && state.missions && !state.missionAnswered) {
        const mission = state.missions[state.missionIdx];
        if (mission && mission.type === 'calibrate' && mission.total > 0) {
          state.currentCalValue = Math.max(0, Math.min(mission.total, Math.round((mission.total * percent) / 100)));
          if (typeof updateCalibrationUI === 'function') {
            updateCalibrationUI(mission);
          }
        }
      }
    } catch {}
  }

  function activate2DScene(reason = '') {
    if (activeScene && activeScene.mode === '2d') return;
    if (activeScene && activeScene.dispose) activeScene.dispose();
    activeScene = new ControlRoom2D(sceneContainer, AudioEngine);
    activeScene.onPresetSelected = handleScenePresetSelected;
    if (activeScene.setLiquidTheme) activeScene.setLiquidTheme(currentLiquidTheme, false);
    currentVisualMode = '2d';
    updateSceneModeBadge();
    if (reason) {
      console.info('[Missão Porcentagem] Modo 2D ativado automaticamente:', reason);
    }
  }

  async function tryActivate3DScene() {
    if (!threeModuleCache) {
      threeModuleCache = await loadThreeModule();
    }
    if (!threeModuleCache) {
      webglAvailable = false;
      activate2DScene('Biblioteca 3D offline/bloqueada');
      return false;
    }
    if (activeScene && activeScene.dispose) activeScene.dispose();
    let failed = false;
    const room3d = new ControlRoom3D(threeModuleCache, sceneContainer, AudioEngine, (reason) => {
      failed = true;
      webglAvailable = false;
      activate2DScene(reason);
    });
    if (!failed && room3d.ready) {
      activeScene = room3d;
      activeScene.onPresetSelected = handleScenePresetSelected;
      if (activeScene.setLiquidTheme) activeScene.setLiquidTheme(currentLiquidTheme, false);
      webglAvailable = true;
      currentVisualMode = '3d';
      updateSceneModeBadge();
      return true;
    }
    return false;
  }

  // Start immediately with 2D so first paint is instant and NEVER empty, then upgrade seamlessly to 3D!
  activate2DScene();
  const savedModePref = (() => { try { return localStorage.getItem('sala_tecnica_visual_mode'); } catch { return null; } })();
  if (savedModePref !== '2d') {
    tryActivate3DScene();
  }

  // Safe scene proxy so game logic never crashes regardless of 3D/2D mode
  const sceneProxy = {
    setTankLevel: (i, r, s) => activeScene && activeScene.setTankLevel(i, r, s),
    setActiveTank: (i) => activeScene && activeScene.setActiveTank(i),
    resetRoomForNewGame: () => activeScene && activeScene.resetRoomForNewGame(),
    triggerDeskButtonPress: (i) => activeScene && activeScene.triggerDeskButtonPress(i),
    triggerSuccessEffect: (i) => activeScene && activeScene.triggerSuccessEffect(i),
    triggerErrorEffect: () => activeScene && activeScene.triggerErrorEffect(),
    setVictoryMode: (e) => activeScene && activeScene.setVictoryMode(e),
    fireLaserBeam: (t, c, b) => activeScene && activeScene.fireLaserBeam(t, c, b),
    setLiquidTheme: (themeId, pulse = true) => activeScene && activeScene.setLiquidTheme && activeScene.setLiquidTheme(themeId, pulse)
  };

  // Liquid Energy Color Theme Selector inside #scene-container
  const elLiquidThemeSelector = document.getElementById('liquid-theme-selector');
  if (elLiquidThemeSelector) {
    const themeBtns = Array.from(elLiquidThemeSelector.querySelectorAll('[data-liquid-theme]'));
    const syncThemeButtons = (themeId) => {
      themeBtns.forEach((btn) => {
        const isActive = btn.dataset.liquidTheme === themeId;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
    };
    syncThemeButtons(currentLiquidTheme);

    elLiquidThemeSelector.addEventListener('pointerdown', (e) => e.stopPropagation());
    themeBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const themeId = btn.dataset.liquidTheme || 'classic';
        currentLiquidTheme = themeId;
        try { localStorage.setItem(LIQUID_THEME_STORAGE_KEY, themeId); } catch {}
        syncThemeButtons(themeId);
        AudioEngine.playClick();
        sceneProxy.setLiquidTheme(themeId, true);
      });
    });
  }

  if (elModeBtn) {
    elModeBtn.addEventListener('click', async () => {
      AudioEngine.playClick();
      if (currentVisualMode === '3d') {
        try { localStorage.setItem('sala_tecnica_visual_mode', '2d'); } catch {}
        activate2DScene('Alternado pelo usuário');
      } else {
        try { localStorage.setItem('sala_tecnica_visual_mode', '3d'); } catch {}
        const ok = await tryActivate3DScene();
        if (!ok) {
          showInlineToast('Modo 2D Mantido', 'Este dispositivo está usando o Modo 2D interativo para melhor estabilidade.');
        }
      }
    });
  }

  /* =========================================================================
     PROGRESS & ACHIEVEMENTS PERSISTENCE (localStorage for local progression/badges)
     ========================================================================= */
  const PROGRESS_STORAGE_KEY = 'sala_tecnica_phase_progress_v2';
  const ACHIEVEMENTS_STORAGE_KEY = 'sala_tecnica_achievements_v2';

  function loadPhaseProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(PROGRESS_STORAGE_KEY) || '{}');
      return {
        4: Array.isArray(raw[4]) ? raw[4] : [],
        5: Array.isArray(raw[5]) ? raw[5] : []
      };
    } catch {
      return { 4: [], 5: [] };
    }
  }

  function savePhaseProgress(prog) {
    try { localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(prog)); } catch {}
  }

  const phaseProgress = loadPhaseProgress();

  function getUnlockedMaxPhase(grade) {
    const done = phaseProgress[grade] || [];
    if (done.length === 0) return 1;
    const maxDone = Math.max(...done);
    return Math.min(10, maxDone + 1);
  }

  function markPhaseCompleted(grade, phaseNum) {
    if (!phaseProgress[grade]) phaseProgress[grade] = [];
    if (!phaseProgress[grade].includes(phaseNum)) {
      phaseProgress[grade].push(phaseNum);
      phaseProgress[grade].sort((a, b) => a - b);
      savePhaseProgress(phaseProgress);
    }
  }

  /* --- Collectible Achievements & Medals (10 Badges) --- */
  const BADGE_DEFINITIONS = [
    {
      id: 'first_hit', title: 'Primeira Faísca', desc: 'Acerte sua primeira questão na Sala Técnica.',
      bg: '#fef3c7', target: 1, getProgress: (p) => p.totalCorrect,
      svg: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none"><path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z" fill="#f59e0b" stroke="#92400e" stroke-width="1.6" stroke-linejoin="round"/></svg>'
    },
    {
      id: 'streak_4', title: 'Sequência Imbatível', desc: 'Acerte 4 questões seguidas sem errar.',
      bg: '#e0f2fe', target: 4, getProgress: (p) => p.bestStreak,
      svg: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#38bdf8" stroke="#0369a1" stroke-width="1.6"/><path d="M8 14l2.5-5 2.5 3.5L16 8" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    },
    {
      id: 'calibrator_3', title: 'Calibrador Preciso', desc: 'Conclua 3 calibrações de tanques de energia.',
      bg: '#dcfce7', target: 3, getProgress: (p) => p.totalCalibrations,
      svg: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none"><rect x="6" y="3" width="12" height="18" rx="3" fill="#ffffff" stroke="#047857" stroke-width="1.8"/><rect x="8" y="10" width="8" height="9" rx="1.5" fill="#10b981"/><line x1="6" y1="9" x2="10" y2="9" stroke="#047857" stroke-width="1.6"/><line x1="6" y1="14" x2="10" y2="14" stroke="#047857" stroke-width="1.6"/></svg>'
    },
    {
      id: 'shop_master', title: 'Mestre das Compras', desc: 'Acerte 4 desafios de descontos, acréscimos ou dinheiro.',
      bg: '#ffedd5', target: 4, getProgress: (p) => p.totalShopping,
      svg: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#fb923c" stroke="#9a3412" stroke-width="1.6"/><text x="12" y="16" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="800" font-size="11">R$</text></svg>'
    },
    {
      id: 'chart_pro', title: 'Analista de Gráficos', desc: 'Acerte 3 desafios interpretando gráficos.',
      bg: '#e0e7ff', target: 3, getProgress: (p) => p.totalCharts,
      svg: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none"><rect x="4" y="12" width="4" height="8" rx="1" fill="#4f46e5"/><rect x="10" y="7" width="4" height="13" rx="1" fill="#6366f1"/><rect x="16" y="4" width="4" height="16" rx="1" fill="#818cf8"/></svg>'
    },
    {
      id: 'level1_clear', title: 'Explorador do 4º Ano', desc: 'Conclua pelo menos 1 fase no 4º Ano.',
      bg: '#dbeafe', target: 1, getProgress: (p) => p.grade4PhasesDone,
      svg: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#ffffff" stroke="#1d4ed8" stroke-width="1.8"/><path d="M12 3a9 9 0 0 1 0 18V3z" fill="#3b82f6"/></svg>'
    },
    {
      id: 'level2_clear', title: 'Engenheiro EF05MA06', desc: 'Conclua pelo menos 1 fase no 5º Ano.',
      bg: '#ede9fe', target: 1, getProgress: (p) => p.grade5PhasesDone,
      svg: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none"><polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="#8b5cf6" stroke="#5b21b6" stroke-width="1.6"/><circle cx="12" cy="12" r="3.6" fill="#ffffff"/></svg>'
    },
    {
      id: 'three_stars', title: 'Mente de Ouro', desc: 'Conquiste 3 estrelas ao terminar uma fase.',
      bg: '#fef9c3', target: 1, getProgress: (p) => p.threeStarRuns,
      svg: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1L12 2z" fill="#eab308" stroke="#854d0e" stroke-width="1.5" stroke-linejoin="round"/></svg>'
    },
    {
      id: 'five_phases', title: 'Meio Caminho Percorrido', desc: 'Conclua 5 fases em qualquer ano escolar.',
      bg: '#fce7f3', target: 5, getProgress: (p) => Math.max(p.grade4PhasesDone, p.grade5PhasesDone),
      svg: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#f472b6" stroke="#9d174d" stroke-width="1.6"/><path d="M9 12l2 2 4-4" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/></svg>'
    },
    {
      id: 'veteran_25', title: 'Mestre da Porcentagem', desc: 'Acumule 25 acertos na Sala Técnica.',
      bg: '#ccfbf1', target: 25, getProgress: (p) => p.totalCorrect,
      svg: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none"><path d="M12 2l7 4v6c0 5-3.2 8.6-7 10-3.8-1.4-7-5-7-10V6l7-4z" fill="#14b8a6" stroke="#115e59" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    }
  ];

  let toastQueue = [];
  let toastTimer = null;

  function showInlineToast(kicker, title, svg = null, bg = '#e0f2fe', playChime = false) {
    toastQueue.push({ kicker, title, svg, bg, playChime });
    drainToastQueue();
  }

  function drainToastQueue() {
    if (toastTimer || toastQueue.length === 0) return;
    const item = toastQueue.shift();
    const toastEl = document.getElementById('achievement-toast');
    const emblemEl = document.getElementById('toast-emblem');
    const kickerEl = document.getElementById('toast-kicker');
    const titleEl = document.getElementById('toast-title');
    if (!toastEl) return;

    emblemEl.style.background = item.bg || '#fef3c7';
    emblemEl.innerHTML = item.svg || '<span style="font-size:1.5rem">⚡</span>';
    if (kickerEl) kickerEl.textContent = item.kicker;
    titleEl.textContent = item.title;
    toastEl.classList.add('visible');
    if (item.playChime) AudioEngine.playBadgeUnlock();

    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove('visible');
      toastTimer = window.setTimeout(() => {
        toastTimer = null;
        drainToastQueue();
      }, 320);
    }, 3400);
  }

  const AchievementManager = (() => {
    const defaultProfile = () => ({
      totalCorrect: 0,
      totalCalibrations: 0,
      totalShopping: 0,
      totalCharts: 0,
      bestStreak: 0,
      grade4PhasesDone: 0,
      grade5PhasesDone: 0,
      threeStarRuns: 0,
      unlockedIds: []
    });

    let profile = defaultProfile();

    function load() {
      try {
        const parsed = JSON.parse(localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY) || '{}');
        profile = { ...defaultProfile(), ...parsed };
        if (!Array.isArray(profile.unlockedIds)) profile.unlockedIds = [];
      } catch {
        profile = defaultProfile();
      }
      profile.grade4PhasesDone = (phaseProgress[4] || []).length;
      profile.grade5PhasesDone = (phaseProgress[5] || []).length;
    }

    function save() {
      try { localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(profile)); } catch {}
    }

    function updateCounterUI() {
      const topCount = document.getElementById('top-badges-count');
      if (topCount) topCount.textContent = `(${profile.unlockedIds.length}/${BADGE_DEFINITIONS.length})`;
    }

    function evaluateUnlocks(playChime = true) {
      const newlyUnlocked = [];
      BADGE_DEFINITIONS.forEach(badge => {
        if (!profile.unlockedIds.includes(badge.id) && badge.getProgress(profile) >= badge.target) {
          profile.unlockedIds.push(badge.id);
          newlyUnlocked.push(badge);
        }
      });
      save();
      updateCounterUI();
      newlyUnlocked.forEach(b => {
        showInlineToast('Nova Medalha Desbloqueada!', b.title, b.svg, b.bg, playChime);
      });
      return newlyUnlocked;
    }

    function renderPanel() {
      const grid = document.getElementById('badges-grid');
      if (!grid) return;
      document.getElementById('ach-unlocked-count').textContent = `${profile.unlockedIds.length} / ${BADGE_DEFINITIONS.length}`;
      document.getElementById('ach-total-hits').textContent = String(profile.totalCorrect);
      document.getElementById('ach-best-streak').textContent = String(profile.bestStreak);

      grid.innerHTML = '';
      BADGE_DEFINITIONS.forEach(badge => {
        const unlocked = profile.unlockedIds.includes(badge.id);
        const clamped = Math.min(badge.target, badge.getProgress(profile));
        const pct = Math.round((clamped / badge.target) * 100);
        const card = document.createElement('div');
        card.className = `badge-card ${unlocked ? 'unlocked' : 'locked'}`;
        card.innerHTML = `
          <div class="badge-medallion" ${unlocked ? `style="background:${badge.bg}"` : ''}>${badge.svg}</div>
          <div class="badge-info">
            <div class="badge-top-row">
              <div class="badge-title">${badge.title}</div>
              <span class="badge-state-text ${unlocked ? 'earned' : 'pending'}">${unlocked ? '✓ Desbloqueada' : `${clamped} / ${badge.target}`}</span>
            </div>
            <div class="badge-desc">${badge.desc}</div>
            <div class="badge-progress-track" aria-hidden="true">
              <div class="badge-progress-fill" style="width:${pct}%"></div>
            </div>
          </div>`;
        grid.appendChild(card);
      });
    }

    load();
    return {
      initUI() { updateCounterUI(); renderPanel(); },
      getUnlockedTitles() {
        return BADGE_DEFINITIONS.filter(b => profile.unlockedIds.includes(b.id)).map(b => b.title);
      },
      recordCorrect(question, currentStreak) {
        profile.totalCorrect += 1;
        if (question.type === 'calibrate') profile.totalCalibrations += 1;
        if (question.type === 'shopping' || ['descontos', 'acrescimos', 'dinheiro'].includes(question.skill)) {
          profile.totalShopping += 1;
        }
        if (question.type === 'chart' || question.skill === 'graficos') profile.totalCharts += 1;
        if (currentStreak > profile.bestStreak) profile.bestStreak = currentStreak;
        return evaluateUnlocks(true);
      },
      recordPhaseComplete(grade, starsEarned) {
        profile.grade4PhasesDone = (phaseProgress[4] || []).length;
        profile.grade5PhasesDone = (phaseProgress[5] || []).length;
        if (starsEarned === 3) profile.threeStarRuns += 1;
        window.setTimeout(() => evaluateUnlocks(false), 650);
      },
      openPanel() {
        renderPanel();
        document.getElementById('achievements-overlay').classList.remove('hidden');
      },
      closePanel() {
        document.getElementById('achievements-overlay').classList.add('hidden');
      },
      resetAll() {
        profile = defaultProfile();
        save();
        updateCounterUI();
        renderPanel();
      },
      getNarrationSummary() {
        const names = this.getUnlockedTitles();
        if (names.length === 0) {
          return 'Painel de conquistas. Você ainda não desbloqueou medalhas. Complete as fases para colecionar todas as dez medalhas da sala técnica!';
        }
        return `Painel de conquistas. Você desbloqueou ${names.length} de ${BADGE_DEFINITIONS.length} medalhas: ${names.join(', ')}.`;
      }
    };
  })();

  /* =========================================================================
     ACCESSIBILITY CONTROLS (High Contrast, Low-Vision Font, Voice, Auto-Read, Volume)
     ========================================================================= */
  const a11yState = {
    highContrast: false,
    largeText: false
  };
  try {
    const savedA11y = JSON.parse(localStorage.getItem('sala_tecnica_a11y_v2') || '{}');
    a11yState.highContrast = !!savedA11y.highContrast;
    a11yState.largeText = !!savedA11y.largeText;
  } catch {}

  function applyA11yClasses() {
    document.body.classList.toggle('high-contrast', a11yState.highContrast);
    document.body.classList.toggle('large-text', a11yState.largeText);
    const btnHc = document.getElementById('btn-a11y-contrast');
    const btnLt = document.getElementById('btn-a11y-largetext');
    const btnVoice = document.getElementById('btn-a11y-voice');
    const btnAuto = document.getElementById('btn-a11y-autoread');
    const sliderVol = document.getElementById('a11y-sfx-volume');
    const volReadout = document.getElementById('a11y-sfx-vol-val');

    if (btnHc) {
      btnHc.setAttribute('aria-pressed', String(a11yState.highContrast));
      btnHc.classList.toggle('active', a11yState.highContrast);
      btnHc.textContent = a11yState.highContrast ? 'Alto Contraste: Ligado' : 'Alto Contraste: Desligado';
    }
    if (btnLt) {
      btnLt.setAttribute('aria-pressed', String(a11yState.largeText));
      btnLt.classList.toggle('active', a11yState.largeText);
      btnLt.textContent = a11yState.largeText ? 'Letra Grande (Baixa Visão): Ligado' : 'Letra Grande (Baixa Visão): Desligado';
    }
    if (btnVoice) {
      const vOn = AudioEngine.isVoiceEnabled();
      btnVoice.setAttribute('aria-pressed', String(vOn));
      btnVoice.classList.toggle('active', vOn);
      btnVoice.textContent = vOn ? 'Voz (Narração): Ligada' : 'Voz (Narração): Desligada';
    }
    if (btnAuto) {
      const aOn = AudioEngine.isAutoReadEnabled();
      btnAuto.setAttribute('aria-pressed', String(aOn));
      btnAuto.classList.toggle('active', aOn);
      btnAuto.textContent = aOn ? 'Leitura Automática: Ligada' : 'Leitura Automática: Desligada';
    }
    if (sliderVol && volReadout) {
      const pct = Math.round(AudioEngine.getVolume() * 100);
      sliderVol.value = String(pct);
      volReadout.textContent = `${pct}%`;
    }
    try { localStorage.setItem('sala_tecnica_a11y_v2', JSON.stringify(a11yState)); } catch {}
  }

  /* =========================================================================
     GAME STATE & DOM ELEMENTS
     ========================================================================= */
  const state = {
    screen: 'start', // 'start' | 'playing' | 'victory'
    grade: 4,        // 4 or 5
    selectedPhase: 1, // 1..10
    studentName: '',
    classRoom: '',
    missions: [],
    currentIndex: 0,
    correctCount: 0,
    wrongCount: 0,
    score: 0,
    currentStreak: 0,
    missionAnswered: false,
    currentCalValue: 0,
    dockCollapsed: false,
    startTimeMs: 0,
    skillBreakdown: {},
    lastSavedRecord: null,
    lastSaveResult: null,
    sessionMedals: [],
    // Extra Mode: Tempo & Precisão 3D
    gameMode: 'campaign', // 'campaign' | 'turbo'
    turboTimerId: null,
    turboRemainingSec: 20,
    turboMaxSec: 20,
    turboLastWholeSec: 20,
    turboPrecisionSum: 0,
    turboAnsweredCount: 0,
    turboMaxCombo: 0,
    turboSpeedBonusTotal: 0
  };

  // DOM References
  const elStartOverlay = document.getElementById('start-overlay');
  const elVictoryOverlay = document.getElementById('victory-overlay');
  const elAchievementsOverlay = document.getElementById('achievements-overlay');
  const elGlossaryOverlay = document.getElementById('glossary-overlay');
  const elReportsOverlay = document.getElementById('reports-overlay');
  const elA11yOverlay = document.getElementById('a11y-overlay');
  const elTutorialOverlay = document.getElementById('tutorial-overlay');
  const elDockWrapper = document.getElementById('gameplay-dock-wrapper');
  const elTopProgress = document.getElementById('top-progress');

  const elHudLevel = document.getElementById('hud-level-label');
  const elHudPhase = document.getElementById('hud-phase-label');
  const elHudMissionNum = document.getElementById('hud-mission-num');
  const elHudMissionTotal = document.getElementById('hud-mission-total');
  const elHudScoreNum = document.getElementById('hud-score-num');
  const elMissionProgressFill = document.getElementById('mission-progress-fill');

  const elBtnHome = document.getElementById('btn-home');
  const elBtnTopSpeak = document.getElementById('btn-top-speak');
  const elBtnDockSpeak = document.getElementById('btn-dock-speak');
  const elBtnToggleSfx = document.getElementById('btn-toggle-sfx');
  const elSfxIcon = document.getElementById('sfx-icon');
  const elSfxLabel = document.getElementById('sfx-label');

  const elStudentInput = document.getElementById('student-name-input');
  const elSeriesSelect = document.getElementById('student-series-select');
  const elFormError = document.getElementById('start-form-error');
  const elGradeBtn4 = document.getElementById('level-btn-1');
  const elGradeBtn5 = document.getElementById('level-btn-2');
  const elModeBtnCampaign = document.getElementById('mode-btn-campaign');
  const elModeBtnTurbo = document.getElementById('mode-btn-turbo');
  const elCampaignPhaseSection = document.getElementById('campaign-phase-section');
  const elTurboBriefingCard = document.getElementById('turbo-briefing-card');
  const elTurboTimeBadge = document.getElementById('turbo-time-badge');
  const elTurboBestScore = document.getElementById('turbo-best-score');
  const elTurboBestPrecision = document.getElementById('turbo-best-precision');
  const elTurboBestCombo = document.getElementById('turbo-best-combo');
  const elPhaseGrid = document.getElementById('phase-selector-grid');
  const elBtnStartGame = document.getElementById('btn-start-game');

  const elTurboLiveBar = document.getElementById('turbo-live-bar');
  const elTurboTimerText = document.getElementById('turbo-timer-text');
  const elTurboTimerFill = document.getElementById('turbo-timer-fill');
  const elTurboPrecisionChip = document.getElementById('turbo-precision-chip');
  const elTurboComboChip = document.getElementById('turbo-combo-chip');
  const elCalKbdHint = document.getElementById('cal-kbd-hint');

  const elBtnCollapse = document.getElementById('btn-collapse-dock');
  const elCollapseLabel = document.getElementById('collapse-label');
  const elMissionType = document.getElementById('mission-type-label');
  const elMissionTank = document.getElementById('mission-tank-label');
  const elMissionStudent = document.getElementById('mission-student-label');
  const elMissionPrompt = document.getElementById('mission-prompt');
  const elVisualStage = document.getElementById('question-visual-stage');
  const elBtnHint = document.getElementById('btn-hint');
  const elHintBox = document.getElementById('hint-box');
  const elHintText = document.getElementById('hint-text');
  const elFractionVisual = document.getElementById('fraction-visual');

  const elCalArea = document.getElementById('calibrate-area');
  const elCalCurrentVal = document.getElementById('cal-current-val');
  const elCalTotalVal = document.getElementById('cal-total-val');
  const elCalUnit = document.getElementById('cal-unit');
  const elCalUnitMax = document.getElementById('cal-unit-max');
  const elCalBarFill = document.getElementById('cal-bar-fill');
  const elCalStatusText = document.getElementById('cal-status-text');
  const elStepGroup = document.getElementById('step-buttons-group');
  const elBtnConfirm = document.getElementById('btn-confirm-level');

  const elOptionsGrid = document.getElementById('options-grid');
  const elDragArea = document.getElementById('drag-drop-area');
  const elFeedbackRow = document.getElementById('feedback-row');
  const elFeedbackMsg = document.getElementById('feedback-message');
  const elBtnNext = document.getElementById('btn-next-mission');

  function parseSelectedSeries() {
    const raw = elSeriesSelect ? String(elSeriesSelect.value || '') : '';
    const parts = raw.split('|');
    const grade = Number(parts[0]) === 5 ? 5 : (state.grade === 5 ? 5 : 4);
    const label = sanitizeClassRoomDisplay(parts[1] || `${grade}º Ano`) || `${grade}º Ano`;
    return { grade, label };
  }

  // Restore saved student name & série/ano locally
  try {
    const savedName = localStorage.getItem('sala_tecnica_student_name');
    const savedSeries = localStorage.getItem('sala_tecnica_student_series');
    if (savedName && elStudentInput) elStudentInput.value = savedName;
    if (savedSeries && elSeriesSelect) {
      const hasOpt = Array.from(elSeriesSelect.options).some(o => o.value === savedSeries);
      if (hasOpt) {
        elSeriesSelect.value = savedSeries;
        const parsed = parseSelectedSeries();
        state.grade = parsed.grade;
        state.classRoom = parsed.label;
        elGradeBtn4.classList.toggle('selected', state.grade === 4);
        elGradeBtn4.setAttribute('aria-checked', String(state.grade === 4));
        elGradeBtn5.classList.toggle('selected', state.grade === 5);
        elGradeBtn5.setAttribute('aria-checked', String(state.grade === 5));
      }
    }
  } catch {}

  function setSpeakingUI(isSpeaking) {
    if (elBtnTopSpeak) elBtnTopSpeak.classList.toggle('speaking', isSpeaking);
  }

  function closeAllSecondaryModals() {
    elAchievementsOverlay.classList.add('hidden');
    elGlossaryOverlay.classList.add('hidden');
    elReportsOverlay.classList.add('hidden');
    elA11yOverlay.classList.add('hidden');
    if (elTutorialOverlay) elTutorialOverlay.classList.add('hidden');
  }

  /* --- Phase Selector Grid (10 Phases per Grade, Progressive Unlocking) --- */
  function renderPhaseSelector() {
    const phases = state.grade === 4 ? PHASES_4ANO : PHASES_5ANO;
    const completed = phaseProgress[state.grade] || [];
    const maxUnlocked = getUnlockedMaxPhase(state.grade);
    if (state.selectedPhase > maxUnlocked) state.selectedPhase = maxUnlocked;

    elPhaseGrid.innerHTML = '';
    phases.forEach(p => {
      const isDone = completed.includes(p.phase);
      const isUnlocked = p.phase <= maxUnlocked;
      const isSelected = p.phase === state.selectedPhase;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `phase-chip ${isSelected ? 'selected' : ''} ${isDone ? 'completed' : ''} ${!isUnlocked ? 'locked' : ''}`;
      btn.disabled = !isUnlocked;
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.setAttribute('aria-label', `${p.title}. ${isDone ? 'Concluída' : isUnlocked ? 'Desbloqueada' : 'Bloqueada'}`);
      btn.innerHTML = `
        <span class="phase-num">Fase ${p.phase}</span>
        <span class="phase-status">${isDone ? '★ Concluída' : isUnlocked ? 'Pronta' : '🔒 Bloqueada'}</span>
      `;
      btn.title = `${p.title} — ${p.theme}`;
      btn.addEventListener('click', () => {
        if (!isUnlocked) return;
        AudioEngine.playClick();
        state.selectedPhase = p.phase;
        renderPhaseSelector();
      });
      elPhaseGrid.appendChild(btn);
    });

    const activePhaseObj = phases.find(p => p.phase === state.selectedPhase) || phases[0];
    renderStartModeUI(activePhaseObj);
  }

  function renderStartModeUI(activePhaseObj = null) {
    const isTurbo = state.gameMode === 'turbo';
    if (elModeBtnCampaign) {
      elModeBtnCampaign.classList.toggle('selected', !isTurbo);
      elModeBtnCampaign.setAttribute('aria-checked', String(!isTurbo));
    }
    if (elModeBtnTurbo) {
      elModeBtnTurbo.classList.toggle('selected', isTurbo);
      elModeBtnTurbo.setAttribute('aria-checked', String(isTurbo));
    }
    if (elCampaignPhaseSection) {
      elCampaignPhaseSection.style.display = isTurbo ? 'none' : 'block';
    }
    if (elTurboBriefingCard) {
      elTurboBriefingCard.classList.toggle('visible', isTurbo);
    }

    const secPerTank = TURBO_CONFIG.timeLimitByGrade[state.grade === 5 ? 5 : 4];
    if (elTurboTimeBadge) {
      elTurboTimeBadge.textContent = `${secPerTank}s por tanque · ${TURBO_CONFIG.missionsPerRun} tanques (${state.grade}º Ano)`;
    }
    const rec = loadTurboRecord(state.grade);
    if (elTurboBestScore) elTurboBestScore.textContent = rec ? `${rec.score} pts` : '—';
    if (elTurboBestPrecision) elTurboBestPrecision.textContent = rec ? `${rec.avgPrecision}%` : '—';
    if (elTurboBestCombo) elTurboBestCombo.textContent = rec ? `x${rec.maxCombo}` : '—';

    if (isTurbo) {
      elBtnStartGame.textContent = `⚡ Iniciar Modo Turbo 3D (${TURBO_CONFIG.missionsPerRun} Calibrações) →`;
    } else {
      const phases = state.grade === 4 ? PHASES_4ANO : PHASES_5ANO;
      const ph = activePhaseObj || phases.find(p => p.phase === state.selectedPhase) || phases[0];
      elBtnStartGame.textContent = `Iniciar ${ph.title} (4 Questões) →`;
    }
  }

  function selectGameMode(mode) {
    AudioEngine.playClick();
    state.gameMode = mode === 'turbo' ? 'turbo' : 'campaign';
    renderStartModeUI();
  }

  function selectGrade(grade, syncDropdown = true) {
    AudioEngine.playClick();
    state.grade = grade;
    elGradeBtn4.classList.toggle('selected', grade === 4);
    elGradeBtn4.setAttribute('aria-checked', String(grade === 4));
    elGradeBtn5.classList.toggle('selected', grade === 5);
    elGradeBtn5.setAttribute('aria-checked', String(grade === 5));
    if (syncDropdown && elSeriesSelect) {
      const cur = parseSelectedSeries();
      if (cur.grade !== grade) {
        elSeriesSelect.value = `${grade}|${grade}º Ano`;
      }
    }
    state.selectedPhase = getUnlockedMaxPhase(grade);
    renderPhaseSelector();
  }

  /* --- Turbo Mode Countdown Timer & Telemetry --- */
  function stopTurboTimer() {
    if (state.turboTimerId) {
      clearInterval(state.turboTimerId);
      state.turboTimerId = null;
    }
  }

  function updateTurboTelemetryUI() {
    if (!elTurboLiveBar) return;
    if (state.gameMode !== 'turbo') {
      elTurboLiveBar.classList.remove('visible', 'warning', 'danger');
      if (elCalKbdHint) elCalKbdHint.classList.remove('visible');
      return;
    }
    elTurboLiveBar.classList.add('visible');
    if (elCalKbdHint) elCalKbdHint.classList.add('visible');

    const rem = Math.max(0, state.turboRemainingSec);
    const pct = state.turboMaxSec > 0 ? Math.max(0, Math.min(100, (rem / state.turboMaxSec) * 100)) : 0;
    if (elTurboTimerText) elTurboTimerText.textContent = `⏱ ${rem.toFixed(1)}s`;
    if (elTurboTimerFill) elTurboTimerFill.style.width = `${pct.toFixed(1)}%`;

    elTurboLiveBar.classList.toggle('warning', rem <= 8 && rem > 4);
    elTurboLiveBar.classList.toggle('danger', rem <= 4);

    const avgPrec = state.turboAnsweredCount > 0
      ? Math.round(state.turboPrecisionSum / state.turboAnsweredCount)
      : 100;
    if (elTurboPrecisionChip) elTurboPrecisionChip.textContent = `🎯 Precisão: ${avgPrec}%`;
    if (elTurboComboChip) {
      elTurboComboChip.textContent = `🔥 Combo x${state.currentStreak}`;
      elTurboComboChip.classList.toggle('combo-hot', state.currentStreak >= 2);
    }
  }

  function startTurboTimer(limitSec) {
    stopTurboTimer();
    state.turboMaxSec = limitSec;
    state.turboRemainingSec = limitSec;
    state.turboLastWholeSec = Math.ceil(limitSec);
    updateTurboTelemetryUI();

    const startedAt = performance.now();
    state.turboTimerId = window.setInterval(() => {
      if (state.screen !== 'playing' || state.missionAnswered || state.gameMode !== 'turbo') {
        stopTurboTimer();
        return;
      }
      const elapsedSec = (performance.now() - startedAt) / 1000;
      const rem = Math.max(0, limitSec - elapsedSec);
      state.turboRemainingSec = rem;

      const whole = Math.ceil(rem);
      if (whole < state.turboLastWholeSec && whole > 0 && whole <= 5) {
        AudioEngine.playTimerTick(whole <= 3);
      }
      state.turboLastWholeSec = whole;
      updateTurboTelemetryUI();

      if (rem <= 0) {
        stopTurboTimer();
        AudioEngine.playTimeUp();
        handleCalibrationConfirm(true);
      }
    }, 100);
  }

  function buildPhaseMissions(grade, phaseNumber) {
    const bank = grade === 4 ? QUESTIONS_4ANO : QUESTIONS_5ANO;
    // Strict grade isolation check
    const phaseQuestions = bank.filter(q => q.grade === grade && q.phase === phaseNumber);
    // Randomize order & shuffle options / drag items without repeating questions
    return shuffle(phaseQuestions).map((q, idx) => {
      const cloned = {
        ...q,
        index: idx,
        tankIndex: idx % 4,
        typeLabel: MODALITY_LABELS[q.type] || 'Desafio',
        hintData: getHintData(q.hint)
      };
      if (Array.isArray(q.options)) {
        cloned.shuffledOptions = q.type === 'true_false' ? ['Verdadeiro', 'Falso'] : shuffle(q.options);
      }
      if (Array.isArray(q.pairs)) {
        cloned.shuffledItems = shuffle(q.pairs.map(p => p.item));
        cloned.shuffledTargets = shuffle(q.pairs.map(p => p.target));
      }
      return cloned;
    });
  }

  function getCurrentNarrationText() {
    if (state.screen === 'start') {
      return 'Bem-vindo à Sala Técnica: Missão Porcentagem! Digite seu nome, selecione sua série e ano, escolha uma fase e clique em iniciar.';
    }
    if (state.screen === 'victory') {
      const total = state.missions.length || 4;
      const pct = Math.round((state.correctCount / total) * 100);
      return `Parabéns, ${state.studentName}! Você concluiu a Fase ${state.selectedPhase} do ${state.grade}º ano com ${state.correctCount} acertos de ${total}, aproveitamento de ${pct} por cento e ${state.score} pontos!`;
    }
    const m = state.missions[state.currentIndex];
    if (!m) return '';
    let extra = '';
    if (m.type === 'calibrate') {
      extra = 'Use os botões de somar e subtrair para calibrar o tanque e clique em Confirmar Nível.';
    } else if (m.type === 'drag_drop') {
      extra = `Associe os pares corretamente: ${m.shuffledItems.join(', ')}.`;
    } else if (m.shuffledOptions) {
      extra = `Alternativas: ${m.shuffledOptions.join(', ')}.`;
    }
    return `Fase ${state.selectedPhase}, questão ${state.currentIndex + 1} de ${state.missions.length}. ${m.prompt} ${extra}`;
  }

  function startPhaseGame(phaseOverride = null) {
    const cleanName = sanitizeStudentName(elStudentInput.value);
    const { grade: selectedGrade, label: cleanSeries } = parseSelectedSeries();
    if (!cleanName) {
      AudioEngine.playError();
      elFormError.textContent = 'Por favor, informe seu nome antes de começar!';
      elFormError.classList.add('visible');
      elStudentInput.focus();
      return;
    }
    elFormError.classList.remove('visible');

    state.grade = selectedGrade;
    if (phaseOverride !== null) {
      state.selectedPhase = phaseOverride;
    }

    AudioEngine.playSuccess();
    AudioEngine.stopSpeech();

    state.studentName = cleanName;
    state.classRoom = cleanSeries;
    try {
      localStorage.setItem('sala_tecnica_student_name', cleanName);
      localStorage.setItem('sala_tecnica_student_series', `${selectedGrade}|${cleanSeries}`);
    } catch {}

    state.screen = 'playing';
    stopTurboTimer();
    if (state.gameMode === 'turbo') {
      state.missions = buildTurboMissions(state.grade, shuffle, getHintData);
    } else {
      state.missions = buildPhaseMissions(state.grade, state.selectedPhase);
    }
    state.currentIndex = 0;
    state.correctCount = 0;
    state.wrongCount = 0;
    state.score = 0;
    state.currentStreak = 0;
    state.turboPrecisionSum = 0;
    state.turboAnsweredCount = 0;
    state.turboMaxCombo = 0;
    state.turboSpeedBonusTotal = 0;
    state.skillBreakdown = {};
    state.sessionMedals = [];
    state.startTimeMs = Date.now();
    state.dockCollapsed = false;

    elDockWrapper.classList.remove('collapsed');
    elCollapseLabel.textContent = '▾ Esconder Painel';
    ConfettiCelebration.stop();
    elStartOverlay.classList.add('hidden');
    elVictoryOverlay.classList.add('hidden');
    closeAllSecondaryModals();
    elDockWrapper.classList.remove('hidden');
    elTopProgress.style.visibility = 'visible';
    elBtnHome.style.display = 'inline-flex';

    elHudLevel.textContent = `${state.grade}º Ano`;
    elHudPhase.textContent = state.gameMode === 'turbo' ? '⚡ Modo Turbo 3D' : `Fase ${state.selectedPhase}/10`;
    elHudMissionTotal.textContent = String(state.missions.length);
    elMissionStudent.textContent = `${state.studentName} (${state.classRoom})`;

    sceneProxy.resetRoomForNewGame();
    loadMission(0);
  }

  function goHome() {
    AudioEngine.playClick();
    AudioEngine.stopSpeech();
    stopTurboTimer();
    ConfettiCelebration.stop();
    state.screen = 'start';
    sceneProxy.setVictoryMode(false);
    closeAllSecondaryModals();
    elStartOverlay.classList.remove('hidden');
    elVictoryOverlay.classList.add('hidden');
    elDockWrapper.classList.add('hidden');
    elTopProgress.style.visibility = 'hidden';
    elBtnHome.style.display = 'none';
    renderPhaseSelector();
  }

  function renderHintVisual(hint) {
    elHintText.textContent = hint.text;
    elFractionVisual.innerHTML = '';
    if (hint.parts && hint.parts > 0) {
      const bar = document.createElement('div');
      bar.className = 'fraction-bar';
      bar.setAttribute('aria-label', hint.caption);
      for (let i = 0; i < hint.parts; i++) {
        const seg = document.createElement('div');
        seg.className = 'fraction-seg' + (i < hint.filled ? ' filled' : '');
        bar.appendChild(seg);
      }
      const cap = document.createElement('span');
      cap.className = 'fraction-caption';
      cap.textContent = hint.caption;
      elFractionVisual.append(bar, cap);
    }
  }

  function updateCalibrationUI(mission) {
    const ratio = mission.total > 0 ? state.currentCalValue / mission.total : 0;
    const pct = Math.round(ratio * 100);
    elCalCurrentVal.textContent = String(state.currentCalValue);
    elCalBarFill.style.width = `${pct}%`;

    if (ratio < 0.35) {
      elCalBarFill.style.backgroundColor = '#ef4444';
      elCalStatusText.style.color = '#b91c1c';
      elCalStatusText.textContent = `▲ ${pct}% (Baixo)`;
    } else if (ratio < 0.75) {
      elCalBarFill.style.backgroundColor = '#f59e0b';
      elCalStatusText.style.color = '#b45309';
      elCalStatusText.textContent = `◆ ${pct}% (Carregando)`;
    } else {
      elCalBarFill.style.backgroundColor = '#059669';
      elCalStatusText.style.color = '#047857';
      elCalStatusText.textContent = `● ${pct}% (Alto/Estável)`;
    }

    // Update BOTH the 3D/2D room tank AND the inline SVG tank simulation in real time!
    sceneProxy.setTankLevel(mission.tankIndex, ratio, state.missionAnswered);
    elVisualStage.innerHTML = renderTankSvg(pct, `${state.currentCalValue} ${mission.shortUnit} de ${mission.total} ${mission.shortUnit}`, false);
    elVisualStage.style.display = 'flex';
  }

  /* --- Drag & Drop (HTML5 + Tap/Keyboard Accessible Pairing) --- */
  function renderDragDropUI(mission) {
    elDragArea.innerHTML = '';
    elDragArea.style.display = 'flex';

    let selectedChipText = null;
    const assignments = {}; // target -> item

    const instructions = document.createElement('div');
    instructions.className = 'dd-help';
    instructions.textContent = 'Arraste cada cartão para o quadro certo (ou clique em um cartão e depois no quadro para encaixar):';

    const poolRow = document.createElement('div');
    poolRow.className = 'dd-pool';
    poolRow.setAttribute('role', 'list');
    poolRow.setAttribute('aria-label', 'Cartões disponíveis');

    const targetsRow = document.createElement('div');
    targetsRow.className = 'dd-targets';

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'btn-primary btn-success';
    confirmBtn.textContent = 'Confirmar Associações';
    confirmBtn.disabled = true;

    function refreshDragUI() {
      const placedItems = new Set(Object.values(assignments));
      poolRow.innerHTML = '';
      mission.shuffledItems.forEach((itemText, idx) => {
        if (placedItems.has(itemText)) return;
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `dd-chip ${selectedChipText === itemText ? 'selected' : ''}`;
        chip.textContent = itemText;
        chip.draggable = !state.missionAnswered;
        chip.setAttribute('aria-pressed', String(selectedChipText === itemText));
        chip.addEventListener('dragstart', (e) => {
          selectedChipText = itemText;
          e.dataTransfer.setData('text/plain', itemText);
        });
        chip.addEventListener('click', () => {
          if (state.missionAnswered) return;
          AudioEngine.playButtonLaserClick(idx);
          selectedChipText = selectedChipText === itemText ? null : itemText;
          refreshDragUI();
        });
        poolRow.appendChild(chip);
      });

      targetsRow.innerHTML = '';
      mission.shuffledTargets.forEach((targetText, idx) => {
        const slot = document.createElement('button');
        slot.type = 'button';
        const placed = assignments[targetText] || null;
        slot.className = `dd-slot ${placed ? 'filled' : ''} ${selectedChipText && !placed ? 'awaiting' : ''}`;
        slot.innerHTML = `
          <span class="dd-slot-label">${targetText}</span>
          <span class="dd-slot-value">${placed ? placed + ' ✕' : 'Solte ou clique aqui'}</span>
        `;
        slot.addEventListener('dragover', (e) => { e.preventDefault(); slot.classList.add('dragover'); });
        slot.addEventListener('dragleave', () => slot.classList.remove('dragover'));
        slot.addEventListener('drop', (e) => {
          e.preventDefault();
          slot.classList.remove('dragover');
          if (state.missionAnswered) return;
          const dragged = e.dataTransfer.getData('text/plain') || selectedChipText;
          if (dragged) {
            // Remove from any previous slot
            for (const k of Object.keys(assignments)) {
              if (assignments[k] === dragged) delete assignments[k];
            }
            assignments[targetText] = dragged;
            selectedChipText = null;
            AudioEngine.playLaserZap(1.0 + idx * 0.15);
            sceneProxy.fireLaserBeam(mission.tankIndex, 0x38bdf8, idx);
            refreshDragUI();
          }
        });
        slot.addEventListener('click', () => {
          if (state.missionAnswered) return;
          if (selectedChipText) {
            for (const k of Object.keys(assignments)) {
              if (assignments[k] === selectedChipText) delete assignments[k];
            }
            assignments[targetText] = selectedChipText;
            selectedChipText = null;
            AudioEngine.playLaserZap(1.0 + idx * 0.15);
            sceneProxy.fireLaserBeam(mission.tankIndex, 0x38bdf8, idx);
            refreshDragUI();
          } else if (placed) {
            delete assignments[targetText];
            AudioEngine.playClick();
            refreshDragUI();
          }
        });
        targetsRow.appendChild(slot);
      });

      const allPlaced = Object.keys(assignments).length === mission.pairs.length;
      confirmBtn.disabled = !allPlaced || state.missionAnswered;
    }

    confirmBtn.addEventListener('click', () => {
      if (state.missionAnswered) return;
      AudioEngine.playEnergyShot(mission.tankPercent / 100);
      sceneProxy.fireLaserBeam(mission.tankIndex, 0x10b981, 4);

      const allCorrect = mission.pairs.every(p => assignments[p.target] === p.item);
      const correctSummary = mission.pairs.map(p => `${p.item} → ${p.target}`).join(' | ');
      if (allCorrect) {
        onQuestionResult(mission, true, correctSummary);
      } else {
        onQuestionResult(mission, false, correctSummary);
      }
      confirmBtn.disabled = true;
    });

    const footer = document.createElement('div');
    footer.style.display = 'flex';
    footer.style.justifyContent = 'flex-end';
    footer.appendChild(confirmBtn);

    elDragArea.append(instructions, poolRow, targetsRow, footer);
    refreshDragUI();
  }

  function loadMission(index) {
    const mission = state.missions[index];
    if (!mission) return;

    AudioEngine.stopSpeech();
    state.currentIndex = index;
    state.missionAnswered = false;
    state.currentCalValue = 0;

    // Update progress bar & HUD
    elHudMissionNum.textContent = String(index + 1);
    elHudScoreNum.textContent = `${state.score} pts`;
    if (elMissionProgressFill) {
      elMissionProgressFill.style.width = `${Math.round((index / state.missions.length) * 100)}%`;
    }

    elMissionType.textContent = mission.typeLabel;
    elMissionTank.textContent = TANK_NAMES[mission.tankIndex];
    elMissionPrompt.innerHTML = mission.prompt;

    // Reset hint & feedback
    elHintBox.classList.remove('visible');
    elBtnHint.setAttribute('aria-expanded', 'false');
    renderHintVisual(mission.hintData);

    elFeedbackRow.className = 'feedback-row';
    elBtnNext.style.display = 'none';

    sceneProxy.setActiveTank(mission.tankIndex);

    // Hide all interaction areas first
    stopTurboTimer();
    updateTurboTelemetryUI();
    elCalArea.style.display = 'none';
    elOptionsGrid.style.display = 'none';
    elDragArea.style.display = 'none';
    elVisualStage.style.display = 'none';
    elVisualStage.innerHTML = '';

    if (mission.type === 'calibrate') {
      elCalArea.style.display = 'flex';
      elCalTotalVal.textContent = String(mission.total);
      elCalUnit.textContent = mission.shortUnit;
      elCalUnitMax.textContent = mission.shortUnit;
      elBtnConfirm.disabled = false;

      elStepGroup.innerHTML = '';
      mission.steps.forEach((step, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn-step ${step < 0 ? 'minus' : 'plus'}`;
        btn.textContent = step > 0 ? `+${step}` : String(step);
        btn.setAttribute('aria-label', step > 0 ? `Adicionar ${step} ${mission.unit}` : `Retirar ${Math.abs(step)} ${mission.unit}`);
        btn.addEventListener('click', () => {
          if (state.missionAnswered) return;
          const nextVal = Math.max(0, Math.min(mission.total, state.currentCalValue + step));
          if (nextVal !== state.currentCalValue) {
            state.currentCalValue = nextVal;
            const ratio = state.currentCalValue / mission.total;
            if (step > 0) {
              AudioEngine.playFill(ratio);
              AudioEngine.playLaserZap(0.95 + ratio * 0.45);
            } else {
              AudioEngine.playDrain(ratio);
              AudioEngine.playLaserZap(0.72 + ratio * 0.25);
            }
            sceneProxy.triggerDeskButtonPress(idx);
            sceneProxy.fireLaserBeam(mission.tankIndex, step > 0 ? 0x38bdf8 : 0xf97316, idx);
            updateCalibrationUI(mission);
          } else {
            AudioEngine.playLaserZap(0.65);
          }
        });
        elStepGroup.appendChild(btn);
      });
      updateCalibrationUI(mission);
      if (state.gameMode === 'turbo') {
        startTurboTimer(mission.timeLimitSec || 20);
      } else {
        stopTurboTimer();
        updateTurboTelemetryUI();
      }
    } else if (mission.type === 'drag_drop') {
      sceneProxy.setTankLevel(mission.tankIndex, (mission.tankPercent || 50) / 100, false);
      renderDragDropUI(mission);
    } else {
      // Visual card (tank / pie / bar chart / price tag / coins / grid / compare)
      const visHtml = renderQuestionVisual(mission);
      if (visHtml) {
        elVisualStage.innerHTML = visHtml;
        elVisualStage.style.display = 'flex';
      }

      // Set 3D/2D tank height dynamically
      if (mission.type === 'visual_match') {
        sceneProxy.setTankLevel(mission.tankIndex, (mission.tankPercent || 50) / 100, false);
      } else {
        sceneProxy.setTankLevel(mission.tankIndex, 0.20, false);
      }

      elOptionsGrid.style.display = 'grid';
      elOptionsGrid.className = `options-grid cols-${Math.min(4, mission.shuffledOptions.length)}`;
      elOptionsGrid.innerHTML = '';

      mission.shuffledOptions.forEach((optLabel, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option-btn';
        if (mission.type === 'true_false') {
          btn.classList.add(optLabel === 'Verdadeiro' ? 'tf-true' : 'tf-false');
          btn.textContent = optLabel === 'Verdadeiro' ? '✓ Verdadeiro' : '✗ Falso';
        } else {
          btn.textContent = optLabel;
        }
        btn.setAttribute('aria-label', `Alternativa ${idx + 1}: ${optLabel}`);
        btn.addEventListener('click', () => handleOptionAnswer(mission, optLabel, btn, idx));
        elOptionsGrid.appendChild(btn);
      });
    }

    // Automatic voice narration if enabled in Accessibility
    if (AudioEngine.isAutoReadEnabled() && AudioEngine.isVoiceEnabled()) {
      window.setTimeout(() => {
        if (state.screen === 'playing' && state.currentIndex === index) {
          AudioEngine.speak(getCurrentNarrationText(), setSpeakingUI);
        }
      }, 220);
    }
  }

  function handleCalibrationConfirm(isTimeout = false) {
    const mission = state.missions[state.currentIndex];
    if (!mission || state.missionAnswered) return;
    stopTurboTimer();
    sceneProxy.triggerDeskButtonPress(4);
    const ratio = mission.total > 0 ? state.currentCalValue / mission.total : 0.5;
    if (!isTimeout) {
      AudioEngine.playEnergyShot(ratio);
      sceneProxy.fireLaserBeam(mission.tankIndex, 0x10b981, 4);
    }

    const isCorrect = state.currentCalValue === mission.targetValue;
    onQuestionResult(mission, isCorrect, mission.correctAnswerText, { isTimeout });
  }

  function handleOptionAnswer(mission, selectedLabel, btnEl, btnIdx) {
    if (state.missionAnswered) return;
    sceneProxy.triggerDeskButtonPress(btnIdx + 1);
    AudioEngine.playEnergyShot((mission.tankPercent || 50) / 100);
    sceneProxy.fireLaserBeam(mission.tankIndex, 0x38bdf8, btnIdx + 1);

    // Fill blank slot visually if modality is 'complete'
    const blankEl = elMissionPrompt.querySelector('.blank-slot');
    if (blankEl) blankEl.textContent = selectedLabel;

    const isCorrect = selectedLabel === mission.correct;
    if (isCorrect) {
      btnEl.classList.add('correct');
    } else {
      btnEl.classList.add('wrong');
      // Highlight the correct option button too so student clearly sees it!
      elOptionsGrid.querySelectorAll('button').forEach((b, i) => {
        if (mission.shuffledOptions[i] === mission.correct) {
          b.classList.add('correct');
        }
      });
    }
    onQuestionResult(mission, isCorrect, mission.correct);
  }

  /**
   * Pedagogical Feedback Engine (Section 6):
   * - Acerto: animação de sucesso + som de acerto + explicação breve + atualiza pontuação
   * - Erro: NÃO encerra a partida + mostra resposta correta + explicação passo a passo + permite continuar
   */
  function onQuestionResult(mission, isCorrect, correctAnswerDisplay, meta = {}) {
    state.missionAnswered = true;
    stopTurboTimer();

    // Track skill breakdown for real reports
    const sk = mission.skill || 'calculo';
    if (!state.skillBreakdown[sk]) state.skillBreakdown[sk] = { total: 0, correct: 0 };
    state.skillBreakdown[sk].total += 1;

    // Disable interactive controls after answer
    elBtnConfirm.disabled = true;
    elStepGroup.querySelectorAll('button').forEach(b => { b.disabled = true; });
    elOptionsGrid.querySelectorAll('button').forEach(b => { b.disabled = true; });

    // Dynamically adjust tank level to show the mission's target percentage!
    const targetPct = mission.tankPercent ?? 50;
    sceneProxy.setTankLevel(mission.tankIndex, targetPct / 100, isCorrect);
    if (mission.type === 'calibrate' && !isCorrect) {
      elVisualStage.innerHTML = renderTankSvg(targetPct, `Alvo correto: ${mission.targetValue} ${mission.shortUnit} (${targetPct}%)`, false);
      elVisualStage.style.display = 'flex';
    }

    let turboEval = null;
    if (state.gameMode === 'turbo' && mission.type === 'calibrate') {
      const nextStreak = isCorrect ? state.currentStreak + 1 : 0;
      turboEval = evaluateTurboPrecision(
        state.currentCalValue,
        mission.targetValue,
        mission.total,
        state.turboRemainingSec,
        nextStreak
      );
      state.turboPrecisionSum += turboEval.precisionPct;
      state.turboAnsweredCount += 1;
    }

    if (isCorrect) {
      state.correctCount += 1;
      state.currentStreak += 1;
      if (state.currentStreak > state.turboMaxCombo) {
        state.turboMaxCombo = state.currentStreak;
      }
      state.skillBreakdown[sk].correct += 1;
      let ptsGained = 100 + Math.min(50, (state.currentStreak - 1) * 15);
      if (turboEval) {
        ptsGained = turboEval.points;
        state.turboSpeedBonusTotal += turboEval.speedBonus;
      }
      state.score += ptsGained;
      elHudScoreNum.textContent = `${state.score} pts`;
      updateTurboTelemetryUI();

      AudioEngine.playSuccess();
      sceneProxy.triggerSuccessEffect(mission.tankIndex);

      const newMedals = AchievementManager.recordCorrect(mission, state.currentStreak);
      newMedals.forEach(m => state.sessionMedals.push(m.title));

      elFeedbackRow.className = 'feedback-row visible success';
      if (turboEval) {
        const bonusParts = [];
        if (turboEval.speedBonus > 0) bonusParts.push(`+${turboEval.speedBonus} tempo`);
        if (turboEval.comboBonus > 0) bonusParts.push(`+${turboEval.comboBonus} combo x${state.currentStreak}`);
        const bonusTxt = bonusParts.length > 0 ? ` (${bonusParts.join(' · ')})` : '';
        elFeedbackMsg.innerHTML = `
          <div class="fb-title">⚡ ${turboEval.tierLabel} (+${ptsGained} pts${bonusTxt})</div>
          <div class="fb-explain">${mission.explanation}</div>
        `;
      } else {
        elFeedbackMsg.innerHTML = `
          <div class="fb-title">🎉 Muito bem! (+${ptsGained} pontos)</div>
          <div class="fb-explain">${mission.explanation}</div>
        `;
      }

      if (AudioEngine.isVoiceEnabled() && AudioEngine.isAutoReadEnabled()) {
        AudioEngine.speak(`Muito bem! ${mission.explanation}`, setSpeakingUI);
      }
    } else {
      state.wrongCount += 1;
      state.currentStreak = 0;
      updateTurboTelemetryUI();

      AudioEngine.playError();
      sceneProxy.triggerErrorEffect();

      const stepsHtml = (mission.stepByStep || [mission.explanation])
        .map(s => `<li>${s}</li>`)
        .join('');

      const missHeader = meta.isTimeout
        ? `⏱ Tempo esgotado! ${turboEval ? `${turboEval.tierLabel} · ` : ''}O alvo exato era: <strong>${correctAnswerDisplay}</strong>`
        : turboEval
          ? `🎯 ${turboEval.tierLabel} (você calibrou ${state.currentCalValue} ${mission.shortUnit}, alvo: <strong>${correctAnswerDisplay}</strong>)`
          : `💡 Quase lá! A resposta correta é: <strong>${correctAnswerDisplay}</strong>`;

      elFeedbackRow.className = 'feedback-row visible retry';
      elFeedbackMsg.innerHTML = `
        <div class="fb-title">${missHeader}</div>
        <div class="fb-explain">Veja o passo a passo para aprender:</div>
        <ul class="fb-steps">${stepsHtml}</ul>
      `;

      if (AudioEngine.isVoiceEnabled() && AudioEngine.isAutoReadEnabled()) {
        AudioEngine.speak(`Quase lá! A resposta correta é ${correctAnswerDisplay}. ${mission.explanation}`, setSpeakingUI);
      }
    }

    elBtnNext.style.display = 'inline-flex';
    elBtnNext.textContent = state.currentIndex < state.missions.length - 1
      ? 'Continuar →'
      : 'Ver Resultado Final →';
    elBtnNext.focus();
  }

  /* =========================================================================
     VICTORY SCREEN & REAL FIREBASE PERSISTENCE (Sections 10 & 11)
     ========================================================================= */
  async function showVictoryScreen() {
    state.screen = 'victory';
    AudioEngine.stopSpeech();

    const isTurbo = state.gameMode === 'turbo';
    stopTurboTimer();

    const total = state.missions.length || (isTurbo ? TURBO_CONFIG.missionsPerRun : 4);
    const isPerfectPhase = total > 0 && state.correctCount === total && state.wrongCount === 0;
    const accuracy = Math.round((state.correctCount / total) * 100);
    const avgPrecision = isTurbo && state.turboAnsweredCount > 0
      ? Math.round(state.turboPrecisionSum / state.turboAnsweredCount)
      : accuracy;
    const durationSeconds = Math.max(1, Math.round((Date.now() - state.startTimeMs) / 1000));
    const starsEarned = accuracy >= 90 ? 3 : accuracy >= 50 ? 2 : 1;

    if (elMissionProgressFill) elMissionProgressFill.style.width = '100%';

    // Unlock next phase progressively ONLY in campaign mode; save Turbo personal record in Turbo mode
    let turboRecordResult = null;
    if (isTurbo) {
      turboRecordResult = saveTurboRecord(state.grade, {
        score: state.score,
        avgPrecision,
        maxCombo: state.turboMaxCombo,
        perfectCount: state.correctCount,
        totalMissions: total
      });
    } else {
      markPhaseCompleted(state.grade, state.selectedPhase);
    }
    AchievementManager.recordPhaseComplete(state.grade, starsEarned);

    if (isPerfectPhase) {
      AudioEngine.playPerfectCelebration();
    } else if (starsEarned === 3) {
      AudioEngine.playThreeStarFanfare();
    } else {
      AudioEngine.playVictory();
    }
    sceneProxy.setVictoryMode(true);

    elDockWrapper.classList.add('hidden');
    elVictoryOverlay.classList.remove('hidden');

    // Animação festiva com confetes na tela quando acertar TODAS as questões da fase
    const elPerfectBanner = document.getElementById('victory-perfect-banner');
    if (elPerfectBanner) {
      elPerfectBanner.classList.toggle('visible', isPerfectPhase);
      if (isTurbo && isPerfectPhase) {
        elPerfectBanner.innerHTML = '<span aria-hidden="true">⚡🎉</span><span>100% PRECISÃO TURBO! Todos os 6 tanques 3D calibrados perfeitamente!</span><span aria-hidden="true">🎊</span>';
      } else {
        elPerfectBanner.innerHTML = '<span aria-hidden="true">🎉</span><span>100% PERFEITO! Você acertou todas as questões da fase!</span><span aria-hidden="true">🎊</span>';
      }
    }
    if (isPerfectPhase) {
      ConfettiCelebration.launch();
    } else {
      ConfettiCelebration.stop();
    }

    const recordTag = isTurbo && turboRecordResult?.isNewRecord ? ' 🏆 Novo Recorde Pessoal!' : '';
    const motivationalMsg = isTurbo
      ? isPerfectPhase
        ? `Velocidade e precisão lendárias, ${state.studentName}! Você calibrou os ${total} tanques 3D com 100% de precisão e bônus de +${state.turboSpeedBonusTotal} pts de tempo!${recordTag}`
        : `Desafio Turbo concluído, ${state.studentName}! Precisão média de ${avgPrecision}% e combo máximo x${state.turboMaxCombo}. Jogue novamente para bater seu recorde!${recordTag}`
      : isPerfectPhase
        ? `Incrível, ${state.studentName}! Você acertou TODAS as questões da fase sem nenhum erro! Desempenho perfeito de engenharia!`
        : starsEarned === 3
          ? `Incrível, ${state.studentName}! Desempenho brilhante de engenharia! Você dominou esta fase!`
          : starsEarned === 2
            ? `Ótimo trabalho, ${state.studentName}! Você está evoluindo muito em porcentagens. Continue assim!`
            : `Parabéns por concluir a fase, ${state.studentName}! Cada tentativa fortalece seu aprendizado. Tente novamente para conquistar 3 estrelas!`;

    document.getElementById('victory-level-kicker').textContent = isTurbo
      ? `⚡ Modo Turbo 3D · ${state.grade}º Ano · Turma ${state.classRoom}${recordTag}`
      : `${state.grade}º Ano · Fase ${state.selectedPhase} de 10 Concluída · Turma ${state.classRoom}`;
    document.getElementById('victory-title').textContent = isTurbo
      ? `Calibração Turbo Concluída, ${state.studentName}!`
      : `Missão Cumprida, ${state.studentName}!`;
    document.getElementById('victory-subtitle').textContent = motivationalMsg;

    document.getElementById('stat-score').textContent = `${state.score} pts`;
    document.getElementById('stat-accuracy').textContent = isTurbo ? `${avgPrecision}% prec.` : `${accuracy}%`;
    document.getElementById('stat-hits-errors').textContent = isTurbo
      ? `${state.correctCount}/${total} · Combo x${state.turboMaxCombo}`
      : `${state.correctCount} acertos · ${state.wrongCount} erros`;
    document.getElementById('stat-time').textContent = isTurbo
      ? `${formatDuration(durationSeconds)} (+${state.turboSpeedBonusTotal})`
      : formatDuration(durationSeconds);

    // Medals earned display
    const medalsWrap = document.getElementById('victory-medals-list');
    const unlockedTitles = AchievementManager.getUnlockedTitles();
    medalsWrap.innerHTML = unlockedTitles.length > 0
      ? unlockedTitles.slice(0, 6).map(t => `<span class="victory-medal-chip">🏅 ${t}</span>`).join('')
      : '<span class="victory-medal-chip muted">Complete mais acertos para desbloquear medalhas!</span>';

    // Stars SVG
    const starsContainer = document.getElementById('victory-stars');
    starsContainer.innerHTML = '';
    for (let s = 1; s <= 3; s++) {
      const earned = s <= starsEarned;
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'currentColor');
      svg.setAttribute('class', `star-icon ${earned ? 'earned' : 'empty'}`);
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z');
      svg.appendChild(path);
      starsContainer.appendChild(svg);
    }

    // Next Phase button (hidden in Turbo mode; shows "JOGAR NOVAMENTE" prominently)
    const btnNextPhase = document.getElementById('btn-next-phase');
    if (!isTurbo && state.selectedPhase < 10) {
      btnNextPhase.style.display = 'inline-flex';
      btnNextPhase.textContent = `Ir para Fase ${state.selectedPhase + 1} →`;
    } else {
      btnNextPhase.style.display = 'none';
    }

    // Real Firebase Save (NEVER simulated!)
    const elDbStatus = document.getElementById('victory-db-status');
    elDbStatus.className = 'db-save-banner saving';
    elDbStatus.textContent = 'Salvando resultado real no banco de dados Firebase Firestore...';

    const payload = {
      studentName: state.studentName,
      classRoom: state.classRoom,
      grade: state.grade,
      phaseNumber: state.selectedPhase,
      completedPhases: [...(phaseProgress[state.grade] || [state.selectedPhase])],
      totalQuestions: total,
      correctCount: state.correctCount,
      wrongCount: state.wrongCount,
      accuracyPercent: accuracy,
      score: state.score,
      stars: starsEarned,
      durationSeconds,
      skillBreakdown: state.skillBreakdown,
      medalsEarned: unlockedTitles
    };

    const saveRes = await FirebaseDB.saveMissionResult(payload);
    state.lastSaveResult = saveRes;
    if (saveRes.ok && saveRes.saved) {
      state.lastSavedRecord = saveRes.data;
      elDbStatus.className = 'db-save-banner saved';
      elDbStatus.textContent = '✓ Resultado salvo de forma permanente no banco de dados Firebase Firestore!';
    } else {
      // Keep local snapshot in memory ONLY for viewing current session, while clearly informing DB error
      state.lastSavedRecord = {
        ...payload,
        classRoomNormalized: normalizeClassRoom(state.classRoom),
        completedPhasesCount: payload.completedPhases.length,
        clientDateIso: new Date().toISOString(),
        notPersisted: true
      };
      elDbStatus.className = 'db-save-banner error';
      elDbStatus.textContent = `⚠ Salvamento não realizado no banco de dados: ${saveRes.error}`;
    }

    if (AudioEngine.isVoiceEnabled() && AudioEngine.isAutoReadEnabled()) {
      AudioEngine.speak(getCurrentNarrationText(), setSpeakingUI);
    }
  }

  /* =========================================================================
     REPORTS MODAL (Individual & Class Reports + Real PDF Export)
     ========================================================================= */
  let activeReportTab = 'individual';
  let loadedClassRecords = [];
  let activeIndividualRecord = null;

  const elRepTabInd = document.getElementById('rep-tab-individual');
  const elRepTabClass = document.getElementById('rep-tab-class');
  const elRepDbAlert = document.getElementById('reports-db-alert');
  const elRepBody = document.getElementById('reports-content-body');
  const elRepFilterBar = document.getElementById('reports-filter-bar');
  const elRepClassFilter = document.getElementById('rep-filter-class');
  const elRepGradeFilter = document.getElementById('rep-filter-grade');
  const elRepBtnPdf = document.getElementById('btn-export-pdf');

  function renderSkillBarsHtml(skillMap) {
    const entries = Object.entries(skillMap || {});
    if (entries.length === 0) return '<p class="rep-empty-note">Nenhuma habilidade registrada.</p>';
    return entries.map(([k, v]) => {
      const total = Number(v.total) || 0;
      const correct = Number(v.correct) || 0;
      const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
      const color = pct >= 75 ? '#059669' : pct >= 50 ? '#d97706' : '#dc2626';
      return `<div class="rep-skill-row">
        <span class="rep-skill-name">${SKILL_LABELS[k] || k}</span>
        <div class="rep-skill-track"><div class="rep-skill-fill" style="width:${pct}%;background:${color}"></div></div>
        <span class="rep-skill-val">${correct}/${total} (${pct}%)</span>
      </div>`;
    }).join('');
  }

  async function refreshReportsView() {
    elRepTabInd.classList.toggle('active', activeReportTab === 'individual');
    elRepTabClass.classList.toggle('active', activeReportTab === 'class');
    elRepFilterBar.style.display = activeReportTab === 'class' ? 'flex' : 'none';

    const dbStatus = await FirebaseDB.init();
    if (!dbStatus.connected) {
      elRepDbAlert.style.display = 'block';
      elRepDbAlert.textContent = `⚠ Conexão com banco de dados indisponível: ${dbStatus.message} Nenhum dado simulado será exibido.`;
    } else {
      elRepDbAlert.style.display = 'none';
    }

    if (activeReportTab === 'individual') {
      elRepBody.innerHTML = '<div class="rep-loading">Carregando resultado individual...</div>';
      let record = state.lastSavedRecord;

      // If no recent session in memory, try fetching the latest saved session for the typed student/series from Firestore
      if (!record && dbStatus.connected) {
        const nameFilter = sanitizeStudentName(elStudentInput.value);
        const { label: seriesFilter } = parseSelectedSeries();
        if (nameFilter) {
          const res = await FirebaseDB.fetchResults({ studentName: nameFilter, classRoom: seriesFilter });
          if (res.ok && res.records.length > 0) record = res.records[0];
        }
      }

      activeIndividualRecord = record;
      if (!record) {
        elRepBtnPdf.disabled = true;
        elRepBody.innerHTML = `
          <div class="rep-empty-box">
            <strong>Nenhum resultado individual disponível ainda.</strong>
            <p>Conclua uma fase (4 questões) para visualizar seu relatório pedagógico completo e exportar em PDF.</p>
          </div>`;
        return;
      }

      elRepBtnPdf.disabled = false;
      const phasesList = Array.isArray(record.completedPhases) && record.completedPhases.length > 0
        ? record.completedPhases.slice().sort((a, b) => a - b).map(p => `Fase ${p}`).join(', ')
        : `Fase ${record.phaseNumber}`;

      elRepBody.innerHTML = `
        <div class="rep-kpi-grid">
          <div class="rep-kpi"><span class="k">Aluno(a)</span><span class="v">${record.studentName}</span></div>
          <div class="rep-kpi"><span class="k">Turma / Ano</span><span class="v">${record.classRoom} · ${record.grade}º Ano</span></div>
          <div class="rep-kpi"><span class="k">Data e Horário</span><span class="v">${formatDatePtBr(record.clientDateIso)}</span></div>
          <div class="rep-kpi"><span class="k">Tempo Utilizado</span><span class="v">${formatDuration(record.durationSeconds)}</span></div>
          <div class="rep-kpi"><span class="k">Questões / Acertos / Erros</span><span class="v">${record.totalQuestions} (${record.correctCount} ✓ / ${record.wrongCount} ✗)</span></div>
          <div class="rep-kpi"><span class="k">Aproveitamento</span><span class="v accent">${record.accuracyPercent}%</span></div>
          <div class="rep-kpi"><span class="k">Pontuação / Estrelas</span><span class="v">${record.score} pts (${record.stars}★)</span></div>
          <div class="rep-kpi"><span class="k">Fases Concluídas</span><span class="v">${record.completedPhasesCount || 1} / 10</span></div>
        </div>
        ${record.notPersisted ? '<div class="rep-warn-inline">⚠ Este resumo é apenas da sessão atual na tela e NÃO foi gravado no banco de dados porque a conexão Firebase falhou.</div>' : ''}
        <h3 class="rep-subhead">Desempenho por Habilidade</h3>
        <div class="rep-skills-box">${renderSkillBarsHtml(record.skillBreakdown)}</div>
        <div class="rep-footer-note"><strong>Fases concluídas:</strong> ${phasesList}</div>
      `;
    } else {
      // Relatório Geral por Turma (100% real from Firestore)
      elRepBody.innerHTML = '<div class="rep-loading">Consultando registros reais no Firebase Firestore...</div>';
      elRepBtnPdf.disabled = true;

      if (!dbStatus.connected) {
        loadedClassRecords = [];
        elRepBody.innerHTML = `
          <div class="rep-empty-box">
            <strong>Banco de dados não conectado.</strong>
            <p>${dbStatus.message}</p>
          </div>`;
        return;
      }

      const classVal = elRepClassFilter.value.trim();
      const gradeVal = elRepGradeFilter.value ? Number(elRepGradeFilter.value) : null;
      const res = await FirebaseDB.fetchResults({ classRoom: classVal, grade: gradeVal });

      if (!res.ok) {
        loadedClassRecords = [];
        elRepBody.innerHTML = `<div class="rep-empty-box"><strong>Erro ao consultar o banco:</strong><p>${res.error}</p></div>`;
        return;
      }

      loadedClassRecords = res.records;
      if (loadedClassRecords.length === 0) {
        elRepBody.innerHTML = `
          <div class="rep-empty-box">
            <strong>Nenhum resultado salvo encontrado para este filtro.</strong>
            <p>Assim que os alunos concluírem fases, os resultados reais aparecerão aqui automaticamente.</p>
          </div>`;
        return;
      }

      elRepBtnPdf.disabled = false;
      const totalQ = loadedClassRecords.reduce((s, r) => s + (Number(r.totalQuestions) || 0), 0);
      const totalHits = loadedClassRecords.reduce((s, r) => s + (Number(r.correctCount) || 0), 0);
      const totalMiss = loadedClassRecords.reduce((s, r) => s + (Number(r.wrongCount) || 0), 0);
      const avgAcc = totalQ > 0 ? Math.round((totalHits / totalQ) * 100) : 0;
      const avgTime = Math.round(loadedClassRecords.reduce((s, r) => s + (Number(r.durationSeconds) || 0), 0) / loadedClassRecords.length);

      const aggSkills = {};
      loadedClassRecords.forEach(r => {
        Object.entries(r.skillBreakdown || {}).forEach(([k, v]) => {
          if (!aggSkills[k]) aggSkills[k] = { total: 0, correct: 0 };
          aggSkills[k].total += Number(v.total) || 0;
          aggSkills[k].correct += Number(v.correct) || 0;
        });
      });

      const tableRows = loadedClassRecords.map(r => `
        <tr>
          <td><strong>${r.studentName}</strong></td>
          <td>${r.classRoom}</td>
          <td>${r.grade}º Ano</td>
          <td>Fase ${r.phaseNumber} (${r.completedPhasesCount || 1}/10)</td>
          <td>${r.correctCount}/${r.totalQuestions} (${r.wrongCount} err.)</td>
          <td><strong>${r.accuracyPercent}%</strong></td>
          <td>${formatDuration(r.durationSeconds)}</td>
          <td>${formatDatePtBr(r.clientDateIso)}</td>
        </tr>
      `).join('');

      elRepBody.innerHTML = `
        <div class="rep-kpi-grid">
          <div class="rep-kpi"><span class="k">Partidas Salvas</span><span class="v">${loadedClassRecords.length}</span></div>
          <div class="rep-kpi"><span class="k">Aproveitamento Médio</span><span class="v accent">${avgAcc}%</span></div>
          <div class="rep-kpi"><span class="k">Total Acertos / Erros</span><span class="v">${totalHits} ✓ / ${totalMiss} ✗</span></div>
          <div class="rep-kpi"><span class="k">Tempo Médio</span><span class="v">${formatDuration(avgTime)}</span></div>
        </div>
        <h3 class="rep-subhead">Desempenho Consolidado por Habilidade</h3>
        <div class="rep-skills-box">${renderSkillBarsHtml(aggSkills)}</div>
        <h3 class="rep-subhead">Histórico Real Salvo no Banco (${loadedClassRecords.length} registros)</h3>
        <div class="rep-table-wrap">
          <table class="rep-table">
            <thead>
              <tr><th>Aluno</th><th>Turma</th><th>Ano</th><th>Fase</th><th>Acertos</th><th>Aprov.</th><th>Tempo</th><th>Data/Hora</th></tr>
            </thead>
            <tbody>${tableRows}</tbody>
          </table>
        </div>
      `;
    }
  }

  function openReportsModal(initialTab = 'individual') {
    AudioEngine.playClick();
    closeAllSecondaryModals();
    activeReportTab = initialTab;
    if (state.classRoom && !elRepClassFilter.value) {
      elRepClassFilter.value = state.classRoom;
    }
    elReportsOverlay.classList.remove('hidden');
    refreshReportsView();
  }

  /* =========================================================================
     ILLUSTRATED GLOSSARY CONTROLLER (Preserved & Expanded with 20%)
     ========================================================================= */
  const GLOSSARY_ENTRIES = [
    {
      percent: 10, fraction: '1/10', name: 'A Décima Parte', parts: 10, filled: 1, color: '#ef4444',
      desc: 'Dividimos o todo em 10 partes iguais e usamos apenas 1 parte.',
      trick: 'Truque do Engenheiro: Para achar 10%, divida o número por 10 (corte o último zero)!',
      sampleTotals: [20, 40, 80, 100, 200, 400]
    },
    {
      percent: 20, fraction: '1/5', name: 'Um Quinto', parts: 5, filled: 1, color: '#0ea5e9',
      desc: 'Dividimos o inteiro em 5 partes iguais e pegamos 1 parte — também é o dobro de 10%!',
      trick: 'Truque do Engenheiro: Ache 10% e dobre o resultado, ou divida o total por 5!',
      sampleTotals: [20, 50, 100, 150, 200, 250]
    },
    {
      percent: 25, fraction: '1/4', name: 'Um Quarto', parts: 4, filled: 1, color: '#f97316',
      desc: 'Dividimos o inteiro em 4 partes exatamente iguais e pegamos 1 parte (a metade da metade!).',
      trick: 'Truque do Engenheiro: Para achar 25%, divida o total por 4!',
      sampleTotals: [20, 40, 80, 100, 200, 400]
    },
    {
      percent: 50, fraction: '1/2', name: 'A Metade', parts: 2, filled: 1, color: '#eab308',
      desc: 'Dividimos o inteiro em 2 partes iguais e usamos 1 parte. O tanque fica exatamente no meio!',
      trick: 'Truque do Engenheiro: 50% é sempre a metade — basta dividir o número total por 2!',
      sampleTotals: [20, 40, 80, 100, 200, 400]
    },
    {
      percent: 75, fraction: '3/4', name: 'Três Quartos', parts: 4, filled: 3, color: '#10b981',
      desc: 'Dividimos o inteiro em 4 partes iguais e enchemos 3 dessas partes! Faltam 25% para completar.',
      trick: 'Truque do Engenheiro: Divida o total por 4 para achar 25% e multiplique por 3!',
      sampleTotals: [20, 40, 80, 100, 200, 400]
    },
    {
      percent: 100, fraction: '1/1', name: 'O Inteiro (Todo)', parts: 1, filled: 1, color: '#06b6d4',
      desc: '100% representa todas as partes juntas: o tanque completamente cheio, sem faltar nada!',
      trick: 'Truque do Engenheiro: 100% é sempre o próprio número total inteiro!',
      sampleTotals: [20, 40, 80, 100, 200, 400]
    }
  ];

  const GlossaryController = (() => {
    let activeIdx = 3; // 50%
    let activeTotal = 100;

    function buildPieSvg(parts, filled, color) {
      const cx = 62, cy = 62, r = 52;
      if (parts === 1) {
        return `<svg width="124" height="124" viewBox="0 0 124 124"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" stroke="#0f172a" stroke-width="2.5"/><text x="${cx}" y="${cy + 7}" text-anchor="middle" fill="#ffffff" font-family="Outfit, sans-serif" font-weight="800" font-size="22">100%</text></svg>`;
      }
      let paths = '';
      for (let i = 0; i < parts; i++) {
        const a1 = -Math.PI / 2 + (i * 2 * Math.PI) / parts;
        const a2 = -Math.PI / 2 + ((i + 1) * 2 * Math.PI) / parts;
        const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
        const x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
        const la = a2 - a1 > Math.PI ? 1 : 0;
        paths += `<path d="M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${la} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z" fill="${i < filled ? color : '#ffffff'}" stroke="#334155" stroke-width="2"/>`;
      }
      return `<svg width="124" height="124" viewBox="0 0 124 124">${paths}<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#0f172a" stroke-width="2.5"/></svg>`;
    }

    function render() {
      const entry = GLOSSARY_ENTRIES[activeIdx];
      if (!entry.sampleTotals.includes(activeTotal)) activeTotal = entry.sampleTotals[2] || 100;

      const tabsEl = document.getElementById('glossary-tabs');
      tabsEl.innerHTML = '';
      GLOSSARY_ENTRIES.forEach((item, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.role = 'tab';
        btn.className = `glossary-tab ${idx === activeIdx ? 'active' : ''}`;
        btn.setAttribute('aria-selected', String(idx === activeIdx));
        btn.innerHTML = `<span>${item.percent}%</span><span class="tab-frac">${item.fraction}</span>`;
        btn.addEventListener('click', () => {
          activeIdx = idx;
          AudioEngine.playFill(item.percent / 100);
          render();
        });
        tabsEl.appendChild(btn);
      });

      document.getElementById('glossary-pie-svg').innerHTML = buildPieSvg(entry.parts, entry.filled, entry.color);
      document.getElementById('glossary-tank-svg').innerHTML = renderTankSvg(entry.percent, '', false);
      document.getElementById('glossary-visual-caption').textContent =
        `${entry.percent}% = ${entry.fraction} (${entry.filled} de ${entry.parts} ${entry.parts === 1 ? 'parte inteira' : 'partes iguais'})`;

      document.getElementById('glossary-concept-title').textContent = `${entry.percent}% — ${entry.name} (${entry.fraction})`;
      document.getElementById('glossary-concept-desc').textContent = entry.desc;
      document.getElementById('glossary-trick-box').textContent = entry.trick;

      const numBtnsEl = document.getElementById('sim-total-buttons');
      numBtnsEl.innerHTML = '';
      entry.sampleTotals.forEach(num => {
        const nb = document.createElement('button');
        nb.type = 'button';
        nb.className = `sim-num-btn ${num === activeTotal ? 'active' : ''}`;
        nb.textContent = String(num);
        nb.addEventListener('click', () => {
          activeTotal = num;
          AudioEngine.playClick();
          render();
        });
        numBtnsEl.appendChild(nb);
      });

      const partVal = activeTotal / entry.parts;
      const resultVal = Math.round((activeTotal * entry.percent) / 100);
      document.getElementById('sim-result-line').textContent = `${entry.percent}% de ${activeTotal} = ${resultVal}`;
      document.getElementById('sim-step-line').textContent = entry.percent === 100
        ? `O inteiro completo continua sendo ${activeTotal}.`
        : entry.filled === 1
          ? `Conta: ${activeTotal} ÷ ${entry.parts} = ${partVal}`
          : `Conta: ${activeTotal} ÷ ${entry.parts} = ${partVal} → ${Array(entry.filled).fill(partVal).join(' + ')} = ${resultVal}`;

      const barEl = document.getElementById('sim-parts-bar');
      barEl.innerHTML = '';
      for (let i = 0; i < entry.parts; i++) {
        const cell = document.createElement('div');
        cell.className = `sim-part-cell ${i < entry.filled ? 'filled' : ''}`;
        if (i < entry.filled) cell.style.backgroundColor = entry.color;
        cell.textContent = String(partVal);
        barEl.appendChild(cell);
      }
    }

    return {
      open() {
        closeAllSecondaryModals();
        render();
        elGlossaryOverlay.classList.remove('hidden');
      },
      close() { elGlossaryOverlay.classList.add('hidden'); },
      getNarrationText() {
        const entry = GLOSSARY_ENTRIES[activeIdx];
        const resVal = Math.round((activeTotal * entry.percent) / 100);
        return `${entry.percent} por cento, que equivale à fração ${entry.name}. ${entry.desc} ${entry.trick} Por exemplo, ${entry.percent} por cento de ${activeTotal} é igual a ${resVal}.`;
      }
    };
  })();

  /* =========================================================================
     EVENT LISTENERS
     ========================================================================= */
  elGradeBtn4.addEventListener('click', () => selectGrade(4, true));
  elGradeBtn5.addEventListener('click', () => selectGrade(5, true));
  if (elSeriesSelect) {
    elSeriesSelect.addEventListener('change', () => {
      const parsed = parseSelectedSeries();
      state.classRoom = parsed.label;
      selectGrade(parsed.grade, false);
    });
  }
  if (elModeBtnCampaign) elModeBtnCampaign.addEventListener('click', () => selectGameMode('campaign'));
  if (elModeBtnTurbo) elModeBtnTurbo.addEventListener('click', () => selectGameMode('turbo'));
  elBtnStartGame.addEventListener('click', () => startPhaseGame());

  document.getElementById('btn-start-listen').addEventListener('click', () => {
    AudioEngine.playClick();
    AudioEngine.speak(getCurrentNarrationText(), setSpeakingUI, true);
  });

  elBtnHome.addEventListener('click', goHome);

  elBtnTopSpeak.addEventListener('click', () => {
    AudioEngine.playClick();
    AudioEngine.speak(getCurrentNarrationText(), setSpeakingUI, true);
  });

  elBtnDockSpeak.addEventListener('click', () => {
    AudioEngine.playClick();
    AudioEngine.speak(getCurrentNarrationText(), setSpeakingUI, true);
  });

  elBtnToggleSfx.addEventListener('click', () => {
    const enabled = AudioEngine.toggleSfx();
    elBtnToggleSfx.classList.toggle('muted', !enabled);
    elBtnToggleSfx.setAttribute('aria-pressed', String(!enabled));
    elSfxIcon.textContent = enabled ? '🔔' : '🔕';
    elSfxLabel.textContent = enabled ? 'Sons: Ligado' : 'Sons: Mudo';
    applyA11yClasses();
  });

  elBtnHint.addEventListener('click', () => {
    const opening = !elHintBox.classList.contains('visible');
    elHintBox.classList.toggle('visible', opening);
    elBtnHint.setAttribute('aria-expanded', String(opening));
    if (opening) {
      AudioEngine.playHint();
      sceneProxy.triggerDeskButtonPress(2);
      if (AudioEngine.isVoiceEnabled() && AudioEngine.isAutoReadEnabled()) {
        AudioEngine.speak(elHintText.textContent, setSpeakingUI);
      }
    } else {
      AudioEngine.playClick();
    }
  });

  elBtnCollapse.addEventListener('click', () => {
    AudioEngine.playClick();
    state.dockCollapsed = !state.dockCollapsed;
    elDockWrapper.classList.toggle('collapsed', state.dockCollapsed);
    elBtnCollapse.setAttribute('aria-expanded', String(!state.dockCollapsed));
    elCollapseLabel.textContent = state.dockCollapsed ? '▴ Mostrar Painel' : '▾ Esconder Painel';
  });

  elBtnConfirm.addEventListener('click', handleCalibrationConfirm);

  elBtnNext.addEventListener('click', () => {
    AudioEngine.playClick();
    if (state.currentIndex < state.missions.length - 1) {
      loadMission(state.currentIndex + 1);
    } else {
      showVictoryScreen();
    }
  });

  // Victory buttons
  document.getElementById('btn-play-again').addEventListener('click', () => startPhaseGame(state.selectedPhase));
  document.getElementById('btn-next-phase').addEventListener('click', () => {
    if (state.selectedPhase < 10) startPhaseGame(state.selectedPhase + 1);
  });
  document.getElementById('btn-victory-result').addEventListener('click', () => openReportsModal('individual'));
  document.getElementById('btn-change-level').addEventListener('click', goHome);
  document.getElementById('btn-victory-listen').addEventListener('click', () => {
    AudioEngine.playClick();
    AudioEngine.speak(getCurrentNarrationText(), setSpeakingUI, true);
  });

  // Reports modal buttons
  document.getElementById('btn-open-reports').addEventListener('click', () => openReportsModal('class'));
  document.getElementById('btn-start-reports').addEventListener('click', () => openReportsModal('class'));
  document.getElementById('btn-close-reports').addEventListener('click', () => {
    AudioEngine.playClick();
    elReportsOverlay.classList.add('hidden');
  });
  elRepTabInd.addEventListener('click', () => {
    AudioEngine.playClick();
    activeReportTab = 'individual';
    refreshReportsView();
  });
  elRepTabClass.addEventListener('click', () => {
    AudioEngine.playClick();
    activeReportTab = 'class';
    refreshReportsView();
  });
  document.getElementById('btn-apply-rep-filter').addEventListener('click', () => {
    AudioEngine.playClick();
    refreshReportsView();
  });
  elRepBtnPdf.addEventListener('click', () => {
    AudioEngine.playClick();
    if (activeReportTab === 'individual' && activeIndividualRecord) {
      const bytes = buildIndividualReportPdfBytes(activeIndividualRecord);
      const safeName = normalizeClassRoom(activeIndividualRecord.studentName) || 'ALUNO';
      downloadPdfBytes(bytes, `relatorio_individual_${safeName}_fase${activeIndividualRecord.phaseNumber}.pdf`);
    } else if (activeReportTab === 'class' && loadedClassRecords.length > 0) {
      const lbl = `${elRepClassFilter.value.trim() || 'Todas as Turmas'} | ${elRepGradeFilter.value ? elRepGradeFilter.value + 'º Ano' : '4º e 5º Ano'}`;
      const bytes = buildClassReportPdfBytes(loadedClassRecords, lbl);
      downloadPdfBytes(bytes, `relatorio_turma_${normalizeClassRoom(elRepClassFilter.value) || 'GERAL'}.pdf`);
    }
  });

  // Accessibility modal buttons
  document.getElementById('btn-open-a11y').addEventListener('click', () => {
    AudioEngine.playClick();
    closeAllSecondaryModals();
    applyA11yClasses();
    elA11yOverlay.classList.remove('hidden');
  });
  document.getElementById('btn-close-a11y').addEventListener('click', () => {
    AudioEngine.playClick();
    elA11yOverlay.classList.add('hidden');
  });
  document.getElementById('btn-a11y-contrast').addEventListener('click', () => {
    AudioEngine.playClick();
    a11yState.highContrast = !a11yState.highContrast;
    applyA11yClasses();
  });
  document.getElementById('btn-a11y-largetext').addEventListener('click', () => {
    AudioEngine.playClick();
    a11yState.largeText = !a11yState.largeText;
    applyA11yClasses();
  });
  document.getElementById('btn-a11y-voice').addEventListener('click', () => {
    AudioEngine.playClick();
    AudioEngine.toggleVoice();
    applyA11yClasses();
  });
  document.getElementById('btn-a11y-autoread').addEventListener('click', () => {
    AudioEngine.playClick();
    AudioEngine.toggleAutoRead();
    applyA11yClasses();
  });
  document.getElementById('btn-a11y-repeat').addEventListener('click', () => {
    AudioEngine.playClick();
    AudioEngine.speak(getCurrentNarrationText(), setSpeakingUI, true);
  });
  document.getElementById('a11y-sfx-volume').addEventListener('input', (e) => {
    const val = Number(e.target.value) / 100;
    AudioEngine.setVolume(val);
    document.getElementById('a11y-sfx-vol-val').textContent = `${Math.round(val * 100)}%`;
    elBtnToggleSfx.classList.toggle('muted', !AudioEngine.isEnabled());
    elSfxIcon.textContent = AudioEngine.isEnabled() ? '🔔' : '🔕';
    elSfxLabel.textContent = AudioEngine.isEnabled() ? 'Sons: Ligado' : 'Sons: Mudo';
  });

  // Achievements controls
  const elBtnResetBadges = document.getElementById('btn-reset-badges');
  let resetConfirmTimer = null;

  function openAchievementsModal() {
    AudioEngine.playClick();
    closeAllSecondaryModals();
    if (resetConfirmTimer) { clearTimeout(resetConfirmTimer); resetConfirmTimer = null; }
    elBtnResetBadges.classList.remove('confirming');
    elBtnResetBadges.textContent = 'Zerar Medalhas';
    AchievementManager.openPanel();
  }

  document.getElementById('btn-open-achievements').addEventListener('click', openAchievementsModal);
  document.getElementById('achievement-toast').addEventListener('click', openAchievementsModal);
  document.getElementById('btn-close-achievements').addEventListener('click', () => {
    AudioEngine.playClick();
    AchievementManager.closePanel();
  });
  document.getElementById('btn-close-achievements-bottom').addEventListener('click', () => {
    AudioEngine.playClick();
    AchievementManager.closePanel();
  });
  document.getElementById('btn-ach-listen').addEventListener('click', () => {
    AudioEngine.playClick();
    AudioEngine.speak(AchievementManager.getNarrationSummary(), setSpeakingUI, true);
  });
  elBtnResetBadges.addEventListener('click', () => {
    if (!elBtnResetBadges.classList.contains('confirming')) {
      AudioEngine.playClick();
      elBtnResetBadges.classList.add('confirming');
      elBtnResetBadges.textContent = 'Clique novamente para confirmar';
      resetConfirmTimer = window.setTimeout(() => {
        elBtnResetBadges.classList.remove('confirming');
        elBtnResetBadges.textContent = 'Zerar Medalhas';
        resetConfirmTimer = null;
      }, 4000);
    } else {
      AudioEngine.playClick();
      clearTimeout(resetConfirmTimer);
      resetConfirmTimer = null;
      elBtnResetBadges.classList.remove('confirming');
      elBtnResetBadges.textContent = 'Zerar Medalhas';
      AchievementManager.resetAll();
    }
  });

  // Interactive Tutorial controller
  const TutorialController = createTutorialController({
    overlay: elTutorialOverlay,
    audio: AudioEngine,
    sceneProxy,
    setSpeakingUI
  });
  const openInteractiveTutorial = () => {
    AudioEngine.playClick();
    closeAllSecondaryModals();
    TutorialController.open(0);
  };
  document.getElementById('btn-open-tutorial').addEventListener('click', openInteractiveTutorial);
  document.getElementById('btn-start-tutorial').addEventListener('click', openInteractiveTutorial);

  // Glossary controls
  document.getElementById('btn-open-glossary').addEventListener('click', () => { AudioEngine.playClick(); GlossaryController.open(); });
  document.getElementById('btn-start-glossary').addEventListener('click', () => { AudioEngine.playClick(); GlossaryController.open(); });
  document.getElementById('btn-close-glossary').addEventListener('click', () => { AudioEngine.playClick(); GlossaryController.close(); });
  document.getElementById('btn-close-glossary-bottom').addEventListener('click', () => { AudioEngine.playClick(); GlossaryController.close(); });
  document.getElementById('btn-glossary-listen').addEventListener('click', () => {
    AudioEngine.playClick();
    AudioEngine.speak(GlossaryController.getNarrationText(), setSpeakingUI, true);
  });

  // Keyboard shortcuts (including fast precision calibration keys!)
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllSecondaryModals();
      return;
    }
    if (state.screen !== 'playing') return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
    if (e.key.toLowerCase() === 'h') elBtnCollapse.click();
    if (e.key.toLowerCase() === 'r') AudioEngine.speak(getCurrentNarrationText(), setSpeakingUI, true);

    const activeMission = state.missions[state.currentIndex];
    if (activeMission && activeMission.type === 'calibrate' && !state.missionAnswered) {
      const stepButtons = [...elStepGroup.querySelectorAll('button')];
      if (e.key === 'ArrowRight' && stepButtons.length >= 4) {
        e.preventDefault();
        // index 2 = fine positive, index 3 = coarse positive
        stepButtons[e.shiftKey ? 3 : 2].click();
      } else if (e.key === 'ArrowLeft' && stepButtons.length >= 4) {
        e.preventDefault();
        // index 1 = fine negative, index 0 = coarse negative
        stepButtons[e.shiftKey ? 0 : 1].click();
      } else if (e.key === 'Enter' && !elBtnConfirm.disabled) {
        e.preventDefault();
        handleCalibrationConfirm(false);
      }
    }
  });

  // Initial UI Sync
  applyA11yClasses();
  AchievementManager.initUI();
  renderPhaseSelector();

  // Sync SFX button state from saved prefs
  elBtnToggleSfx.classList.toggle('muted', !AudioEngine.isEnabled());
  elSfxIcon.textContent = AudioEngine.isEnabled() ? '🔔' : '🔕';
  elSfxLabel.textContent = AudioEngine.isEnabled() ? 'Sons: Ligado' : 'Sons: Mudo';
})();
