/**
 * TurboMode — Modo Extra: Tempo & Precisão 3D
 * Foco exclusivo em calibração rápida e cirúrgica dos tanques 3D/2D com cronômetro por tanque,
 * multiplicador de combo, bônus de velocidade e medidor de precisão.
 * Separação estrita entre 4º Ano e 5º Ano (BNCC EF05MA06).
 */

export const TURBO_CONFIG = {
  missionsPerRun: 6,
  timeLimitByGrade: {
    4: 25, // 25 segundos por tanque no 4º Ano
    5: 20  // 20 segundos por tanque no 5º Ano
  }
};

export const TURBO_POOL_4ANO = [
  {
    id: 'tb_4a_1', grade: 4, type: 'calibrate', skill: 'quantidades',
    tankPercent: 50, total: 100, targetValue: 50, unit: 'litros', shortUnit: 'L', steps: [-20, -5, 5, 20],
    prompt: '⚡ <strong>Alerta Rápido!</strong> Tanque de <strong>100 litros</strong>. Calibre exatamente <strong>50% (metade)</strong> antes que o tempo acabe!',
    correctAnswerText: '50 litros',
    explanation: '50% é a metade. Metade de 100 litros é 50 litros.',
    stepByStep: ['1. 50% significa dividir por 2.', '2. 100 ÷ 2 = 50 litros.'],
    hint: { percent: 50, total: 100, unit: 'litros' }
  },
  {
    id: 'tb_4a_2', grade: 4, type: 'calibrate', skill: 'quantidades',
    tankPercent: 10, total: 100, targetValue: 10, unit: 'litros', shortUnit: 'L', steps: [-10, -5, 5, 10],
    prompt: '⚡ <strong>Calibração Fina!</strong> Reservatório de <strong>100 litros</strong>. Ajuste para <strong>10% (décima parte)</strong> com precisão!',
    correctAnswerText: '10 litros',
    explanation: '10% de 100 litros é 10 litros (100 ÷ 10 = 10).',
    stepByStep: ['1. Para 10%, divida o total por 10.', '2. 100 ÷ 10 = 10 litros.'],
    hint: { percent: 10, total: 100, unit: 'litros' }
  },
  {
    id: 'tb_4a_3', grade: 4, type: 'calibrate', skill: 'quantidades',
    tankPercent: 25, total: 40, targetValue: 10, unit: 'litros', shortUnit: 'L', steps: [-10, -5, 5, 10],
    prompt: '⚡ <strong>Nível Crítico!</strong> O tanque comporta <strong>40 litros</strong>. Carregue <strong>25% (a quarta parte)</strong> agora!',
    correctAnswerText: '10 litros',
    explanation: '25% de 40 litros é 10 litros (40 ÷ 4 = 10).',
    stepByStep: ['1. 25% é um quarto (dividir por 4).', '2. 40 ÷ 4 = 10 litros.'],
    hint: { percent: 25, total: 40, unit: 'litros' }
  },
  {
    id: 'tb_4a_4', grade: 4, type: 'calibrate', skill: 'quantidades',
    tankPercent: 50, total: 60, targetValue: 30, unit: 'kWh', shortUnit: 'kWh', steps: [-10, -5, 5, 10],
    prompt: '⚡ <strong>Bateria Solar!</strong> Capacidade de <strong>60 kWh</strong>. Libere <strong>50% (metade)</strong> no tanque!',
    correctAnswerText: '30 kWh',
    explanation: 'Metade de 60 kWh é exatamente 30 kWh.',
    stepByStep: ['1. 50% equivale à metade.', '2. 60 ÷ 2 = 30 kWh.'],
    hint: { percent: 50, total: 60, unit: 'kWh' }
  },
  {
    id: 'tb_4a_5', grade: 4, type: 'calibrate', skill: 'quantidades',
    tankPercent: 100, total: 80, targetValue: 80, unit: 'kWh', shortUnit: 'kWh', steps: [-20, -10, 10, 20],
    prompt: '⚡ <strong>Carga Máxima!</strong> O núcleo aceita <strong>80 kWh</strong>. Encha <strong>100% (o inteiro)</strong> rapidamente!',
    correctAnswerText: '80 kWh',
    explanation: '100% significa o tanque completamente cheio: 80 kWh.',
    stepByStep: ['1. 100% é o todo completo.', '2. O valor exato é 80 kWh.'],
    hint: { percent: 100, total: 80, unit: 'kWh' }
  },
  {
    id: 'tb_4a_6', grade: 4, type: 'calibrate', skill: 'quantidades',
    tankPercent: 50, total: 200, targetValue: 100, unit: 'litros', shortUnit: 'L', steps: [-25, -10, 10, 25],
    prompt: '⚡ <strong>Super Tanque!</strong> Capacidade total de <strong>200 litros</strong>. Calibre para <strong>50% (metade)</strong>!',
    correctAnswerText: '100 litros',
    explanation: '50% de 200 litros é 100 litros (200 ÷ 2 = 100).',
    stepByStep: ['1. 50% é sempre a metade.', '2. 200 ÷ 2 = 100 litros.'],
    hint: { percent: 50, total: 200, unit: 'litros' }
  },
  {
    id: 'tb_4a_7', grade: 4, type: 'calibrate', skill: 'quantidades',
    tankPercent: 10, total: 200, targetValue: 20, unit: 'litros', shortUnit: 'L', steps: [-20, -5, 5, 20],
    prompt: '⚡ <strong>Fluxo Preciso!</strong> Reservatório de <strong>200 litros</strong>. Encha apenas <strong>10% (décima parte)</strong>!',
    correctAnswerText: '20 litros',
    explanation: '10% de 200 litros é 20 litros (200 ÷ 10 = 20).',
    stepByStep: ['1. Corte o último zero de 200 para achar 10%.', '2. 200 ÷ 10 = 20 litros.'],
    hint: { percent: 10, total: 200, unit: 'litros' }
  },
  {
    id: 'tb_4a_8', grade: 4, type: 'calibrate', skill: 'quantidades',
    tankPercent: 25, total: 100, targetValue: 25, unit: 'litros', shortUnit: 'L', steps: [-10, -5, 5, 10],
    prompt: '⚡ <strong>Quarta Parte!</strong> O tanque comporta <strong>100 litros</strong>. Ajuste exatamente para <strong>25%</strong>!',
    correctAnswerText: '25 litros',
    explanation: '25% de 100 litros é 25 litros (100 ÷ 4 = 25).',
    stepByStep: ['1. 25% significa dividir em 4 partes iguais.', '2. 100 ÷ 4 = 25 litros.'],
    hint: { percent: 25, total: 100, unit: 'litros' }
  },
  {
    id: 'tb_4a_9', grade: 4, type: 'calibrate', skill: 'quantidades',
    tankPercent: 50, total: 40, targetValue: 20, unit: 'litros', shortUnit: 'L', steps: [-10, -5, 5, 10],
    prompt: '⚡ <strong>Resfriamento!</strong> Tanque auxiliar de <strong>40 litros</strong>. Carregue <strong>50% (metade)</strong>!',
    correctAnswerText: '20 litros',
    explanation: '50% de 40 litros é 20 litros (40 ÷ 2 = 20).',
    stepByStep: ['1. 50% é a metade do tanque.', '2. 40 ÷ 2 = 20 litros.'],
    hint: { percent: 50, total: 40, unit: 'litros' }
  },
  {
    id: 'tb_4a_10', grade: 4, type: 'calibrate', skill: 'quantidades',
    tankPercent: 25, total: 80, targetValue: 20, unit: 'kWh', shortUnit: 'kWh', steps: [-10, -5, 5, 10],
    prompt: '⚡ <strong>Estabilizador!</strong> Bateria de <strong>80 kWh</strong>. Calibre exatamente <strong>25% (um quarto)</strong>!',
    correctAnswerText: '20 kWh',
    explanation: '25% de 80 kWh é 20 kWh (80 ÷ 4 = 20).',
    stepByStep: ['1. Divida 80 por 4 (metade da metade).', '2. 80 ÷ 4 = 20 kWh.'],
    hint: { percent: 25, total: 80, unit: 'kWh' }
  }
];

export const TURBO_POOL_5ANO = [
  {
    id: 'tb_5a_1', grade: 5, type: 'calibrate', skill: 'quantidades',
    tankPercent: 25, total: 80, targetValue: 20, unit: 'kWh', shortUnit: 'kWh', steps: [-10, -5, 5, 10],
    prompt: '⚡ <strong>Servidor Turbo!</strong> Bateria de <strong>80 kWh</strong>. Calibre exatamente <strong>25% (um quarto)</strong>!',
    correctAnswerText: '20 kWh',
    explanation: '25% de 80 kWh é 20 kWh (80 ÷ 4 = 20).',
    stepByStep: ['1. 25% = 1/4 do total.', '2. 80 ÷ 4 = 20 kWh.'],
    hint: { percent: 25, total: 80, unit: 'kWh' }
  },
  {
    id: 'tb_5a_2', grade: 5, type: 'calibrate', skill: 'quantidades',
    tankPercent: 75, total: 80, targetValue: 60, unit: 'litros', shortUnit: 'L', steps: [-20, -5, 5, 20],
    prompt: '⚡ <strong>Pressão Alta!</strong> Tanque de <strong>80 litros</strong>. Encha exatamente <strong>75% (três quartos)</strong>!',
    correctAnswerText: '60 litros',
    explanation: '25% de 80 é 20; então 75% (3 partes) é 3 × 20 = 60 litros.',
    stepByStep: ['1. Ache 25%: 80 ÷ 4 = 20 L.', '2. Multiplique por 3: 20 × 3 = 60 litros.'],
    hint: { percent: 75, total: 80, unit: 'litros' }
  },
  {
    id: 'tb_5a_3', grade: 5, type: 'calibrate', skill: 'quantidades',
    tankPercent: 20, total: 100, targetValue: 20, unit: 'litros', shortUnit: 'L', steps: [-10, -5, 5, 10],
    prompt: '⚡ <strong>Fluxo Eólico!</strong> Circuito de <strong>100 litros</strong>. Calibre exatamente <strong>20% (um quinto)</strong>!',
    correctAnswerText: '20 litros',
    explanation: '20% de 100 litros é 20 litros (100 ÷ 5 = 20).',
    stepByStep: ['1. 20% equivale a 1/5 (ou 2 × 10%).', '2. 100 ÷ 5 = 20 litros.'],
    hint: { percent: 20, total: 100, unit: 'litros' }
  },
  {
    id: 'tb_5a_4', grade: 5, type: 'calibrate', skill: 'quantidades',
    tankPercent: 75, total: 120, targetValue: 90, unit: 'kWh', shortUnit: 'kWh', steps: [-20, -5, 5, 20],
    prompt: '⚡ <strong>Gerador Central!</strong> Capacidade de <strong>120 kWh</strong>. Carregue <strong>75% (três quartos)</strong> agora!',
    correctAnswerText: '90 kWh',
    explanation: '25% de 120 é 30 kWh; portanto 75% vale 3 × 30 = 90 kWh.',
    stepByStep: ['1. 120 ÷ 4 = 30 kWh (25%).', '2. 30 × 3 = 90 kWh (75%).'],
    hint: { percent: 75, total: 120, unit: 'kWh' }
  },
  {
    id: 'tb_5a_5', grade: 5, type: 'calibrate', skill: 'quantidades',
    tankPercent: 25, total: 400, targetValue: 100, unit: 'kWh', shortUnit: 'kWh', steps: [-50, -10, 10, 50],
    prompt: '⚡ <strong>Super Bateria!</strong> Suporta <strong>400 kWh</strong>. Ajuste com precisão para <strong>25%</strong>!',
    correctAnswerText: '100 kWh',
    explanation: '25% de 400 kWh é 100 kWh (400 ÷ 4 = 100).',
    stepByStep: ['1. 25% significa dividir por 4.', '2. 400 ÷ 4 = 100 kWh.'],
    hint: { percent: 25, total: 400, unit: 'kWh' }
  },
  {
    id: 'tb_5a_6', grade: 5, type: 'calibrate', skill: 'quantidades',
    tankPercent: 75, total: 200, targetValue: 150, unit: 'litros', shortUnit: 'L', steps: [-25, -10, 10, 25],
    prompt: '⚡ <strong>Cisterna Principal!</strong> Guarda <strong>200 litros</strong>. Calibre para <strong>75% (três quartos)</strong>!',
    correctAnswerText: '150 litros',
    explanation: '25% de 200 é 50; logo 75% é 3 × 50 = 150 litros.',
    stepByStep: ['1. 200 ÷ 4 = 50 L (25%).', '2. 50 × 3 = 150 litros (75%).'],
    hint: { percent: 75, total: 200, unit: 'litros' }
  },
  {
    id: 'tb_5a_7', grade: 5, type: 'calibrate', skill: 'quantidades',
    tankPercent: 20, total: 150, targetValue: 30, unit: 'kWh', shortUnit: 'kWh', steps: [-15, -5, 5, 15],
    prompt: '⚡ <strong>Turbina Rápida!</strong> Total de <strong>150 kWh</strong>. Encha exatamente <strong>20%</strong> do tanque!',
    correctAnswerText: '30 kWh',
    explanation: '10% de 150 é 15; dobrando para 20%, temos 30 kWh.',
    stepByStep: ['1. Ache 10%: 150 ÷ 10 = 15 kWh.', '2. Dobre para 20%: 15 × 2 = 30 kWh.'],
    hint: { percent: 20, total: 150, unit: 'kWh' }
  },
  {
    id: 'tb_5a_8', grade: 5, type: 'calibrate', skill: 'quantidades',
    tankPercent: 10, total: 250, targetValue: 25, unit: 'litros', shortUnit: 'L', steps: [-10, -5, 5, 10],
    prompt: '⚡ <strong>Dosagem Fina!</strong> Reservatório de <strong>250 litros</strong>. Ajuste exatamente <strong>10%</strong>!',
    correctAnswerText: '25 litros',
    explanation: '10% de 250 litros é 25 litros (250 ÷ 10 = 25).',
    stepByStep: ['1. Para 10%, divida por 10 (corte o zero).', '2. 250 ÷ 10 = 25 litros.'],
    hint: { percent: 10, total: 250, unit: 'litros' }
  },
  {
    id: 'tb_5a_9', grade: 5, type: 'calibrate', skill: 'quantidades',
    tankPercent: 25, total: 160, targetValue: 40, unit: 'litros', shortUnit: 'L', steps: [-20, -5, 5, 20],
    prompt: '⚡ <strong>Módulo Criogênico!</strong> Capacidade de <strong>160 litros</strong>. Libere <strong>25% (um quarto)</strong>!',
    correctAnswerText: '40 litros',
    explanation: '25% de 160 litros é 40 litros (160 ÷ 4 = 40).',
    stepByStep: ['1. Divida 160 por 4 partes iguais.', '2. 160 ÷ 4 = 40 litros.'],
    hint: { percent: 25, total: 160, unit: 'litros' }
  },
  {
    id: 'tb_5a_10', grade: 5, type: 'calibrate', skill: 'quantidades',
    tankPercent: 50, total: 120, targetValue: 60, unit: 'kWh', shortUnit: 'kWh', steps: [-20, -5, 5, 20],
    prompt: '⚡ <strong>Equilíbrio 50/50!</strong> Reator de <strong>120 kWh</strong>. Ajuste rapidamente para <strong>50%</strong>!',
    correctAnswerText: '60 kWh',
    explanation: '50% de 120 kWh é 60 kWh (120 ÷ 2 = 60).',
    stepByStep: ['1. 50% é sempre a metade.', '2. 120 ÷ 2 = 60 kWh.'],
    hint: { percent: 50, total: 120, unit: 'kWh' }
  },
  {
    id: 'tb_5a_11', grade: 5, type: 'calibrate', skill: 'quantidades',
    tankPercent: 20, total: 200, targetValue: 40, unit: 'litros', shortUnit: 'L', steps: [-20, -5, 5, 20],
    prompt: '⚡ <strong>Válvula 20%!</strong> Tanque principal de <strong>200 litros</strong>. Calibre exatamente <strong>20%</strong>!',
    correctAnswerText: '40 litros',
    explanation: '10% de 200 é 20; então 20% é 2 × 20 = 40 litros.',
    stepByStep: ['1. 10% de 200 = 20 litros.', '2. 20% = 20 × 2 = 40 litros.'],
    hint: { percent: 20, total: 200, unit: 'litros' }
  },
  {
    id: 'tb_5a_12', grade: 5, type: 'calibrate', skill: 'quantidades',
    tankPercent: 75, total: 400, targetValue: 300, unit: 'kWh', shortUnit: 'kWh', steps: [-50, -25, 25, 50],
    prompt: '⚡ <strong>Potência Máxima 75%!</strong> Banco de <strong>400 kWh</strong>. Carregue <strong>75% (três quartos)</strong>!',
    correctAnswerText: '300 kWh',
    explanation: '25% de 400 é 100 kWh; 3 partes (75%) = 300 kWh.',
    stepByStep: ['1. 400 ÷ 4 = 100 kWh (25%).', '2. 100 × 3 = 300 kWh (75%).'],
    hint: { percent: 75, total: 400, unit: 'kWh' }
  }
];

export function buildTurboMissions(grade, shuffleFn, getHintDataFn) {
  const pool = grade === 5 ? TURBO_POOL_5ANO : TURBO_POOL_4ANO;
  const timeLimitSec = TURBO_CONFIG.timeLimitByGrade[grade === 5 ? 5 : 4];
  const selected = shuffleFn(pool).slice(0, TURBO_CONFIG.missionsPerRun);
  return selected.map((q, idx) => ({
    ...q,
    index: idx,
    tankIndex: idx % 4,
    timeLimitSec,
    typeLabel: '⚡ Calibração Turbo 3D',
    hintData: getHintDataFn(q.hint)
  }));
}

export function evaluateTurboPrecision(currentVal, targetVal, total, remainingSec, nextStreak) {
  const diff = Math.abs(currentVal - targetVal);
  const exact = diff === 0;
  const precisionPct = exact
    ? 100
    : Math.max(0, Math.round((1 - diff / Math.max(1, total)) * 100));

  if (exact) {
    const basePts = 120;
    const speedBonus = Math.max(0, Math.round(remainingSec * 6));
    const comboBonus = Math.min(125, Math.max(0, nextStreak - 1) * 25);
    return {
      exact: true,
      diff: 0,
      precisionPct: 100,
      points: basePts + speedBonus + comboBonus,
      speedBonus,
      comboBonus,
      tierLabel: speedBonus >= 80 ? 'Precisão Cirúrgica + Turbo Relâmpago!' : 'Precisão Cirúrgica (100%)!'
    };
  }

  return {
    exact: false,
    diff,
    precisionPct,
    points: 0,
    speedBonus: 0,
    comboBonus: 0,
    tierLabel: precisionPct >= 85 ? `Quase na mosca! (${precisionPct}% de precisão)` : `Precisão de ${precisionPct}%`
  };
}

const TURBO_STORAGE_KEY = 'sala_tecnica_turbo_records_v1';

export function loadTurboRecord(grade) {
  const g = grade === 5 ? '5' : '4';
  try {
    const raw = localStorage.getItem(TURBO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed[g] ? parsed[g] : null;
  } catch {
    return null;
  }
}

export function saveTurboRecord(grade, { score, avgPrecision, maxCombo, perfectCount, totalMissions }) {
  const g = grade === 5 ? '5' : '4';
  let all = {};
  try {
    const raw = localStorage.getItem(TURBO_STORAGE_KEY);
    if (raw) all = JSON.parse(raw) || {};
  } catch {
    all = {};
  }
  const prev = all[g] || null;
  const isNewRecord = !prev || score > prev.score || (score === prev.score && avgPrecision > prev.avgPrecision);
  if (isNewRecord) {
    all[g] = {
      score,
      avgPrecision,
      maxCombo,
      perfectCount,
      totalMissions,
      updatedAt: new Date().toISOString()
    };
    try {
      localStorage.setItem(TURBO_STORAGE_KEY, JSON.stringify(all));
    } catch {}
  }
  return { isNewRecord, best: all[g] };
}
