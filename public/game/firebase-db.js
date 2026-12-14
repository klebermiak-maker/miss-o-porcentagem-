/**
 * FirebaseDB — Persistência real no Firebase Firestore para Missão Porcentagem
 * - Carrega /firebase-applet-config.json e inicializa Firestore com firestoreDatabaseId explícito
 * - Executa testConnection() na inicialização via getDocFromServer
 * - Implementa handleFirestoreError conforme especificação estruturada
 * - NUNCA simula salvamento nem gera dados fictícios: se o banco estiver indisponível,
 *   informa claramente a necessidade de conexão/configuração.
 */

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
};

export const SKILL_LABELS = {
  calculo: 'Cálculo de Porcentagem',
  quantidades: 'Porcentagem de Quantidades',
  descontos: 'Descontos em Produtos',
  acrescimos: 'Acréscimos de Preços',
  dinheiro: 'Situações com Dinheiro',
  graficos: 'Interpretação de Gráficos',
  fracoes: 'Frações e Porcentagens',
  cotidiano: 'Porcentagens no Cotidiano',
  problemas: 'Problemas Contextualizados',
  comparacao: 'Comparação de Porcentagens',
  visual: 'Representação Visual'
};

export function normalizeClassRoom(raw) {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9\-_]/g, '')
    .slice(0, 20);
}

export function sanitizeStudentName(raw) {
  return String(raw || '')
    .replace(/[^A-Za-zÀ-ÖØ-öø-ÿ0-9 '\-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 30);
}

export function sanitizeClassRoomDisplay(raw) {
  return String(raw || '')
    .replace(/[^A-Za-zÀ-ÖØ-öø-ÿ0-9 º°ª\-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20);
}

function generateValidResultId() {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `res_${ts}_${rand}`;
}

export function createFirebaseDatabase() {
  let db = null;
  let fsMod = null;
  let status = 'initializing'; // 'initializing' | 'connected' | 'unconfigured' | 'offline' | 'error'
  let statusMessage = 'Conectando ao banco de dados...';
  let initPromise = null;

  function handleFirestoreError(error, operationType, path) {
    const errInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: null,
        email: null,
        emailVerified: null,
        isAnonymous: true,
        tenantId: null,
        providerInfo: []
      },
      operationType,
      path
    };
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
  }

  async function init() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      try {
        const res = await fetch('/firebase-applet-config.json', { cache: 'no-store' });
        if (!res.ok) {
          status = 'unconfigured';
          statusMessage = 'Banco de dados não configurado (/firebase-applet-config.json não encontrado). Configure o Firebase para salvar relatórios.';
          return getStatus();
        }
        const cfg = await res.json();
        if (!cfg || !cfg.projectId || !cfg.apiKey || cfg.projectId === 'remixed-project-id') {
          status = 'unconfigured';
          statusMessage = 'Configuração do Firebase incompleta ou ausente. Configure o banco de dados para persistir resultados.';
          return getStatus();
        }

        const [appMod, firestoreMod] = await Promise.all([
          import('https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js'),
          import('https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js')
        ]);

        const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(cfg);
        // CRITICAL: Always pass cfg.firestoreDatabaseId explicitly
        db = cfg.firestoreDatabaseId
          ? firestoreMod.getFirestore(app, cfg.firestoreDatabaseId)
          : firestoreMod.getFirestore(app);
        fsMod = firestoreMod;

        // Mandatory startup connection validation via getDocFromServer
        try {
          await fsMod.getDocFromServer(fsMod.doc(db, 'test', 'connection'));
          status = 'connected';
          statusMessage = 'Banco de dados conectado (Firebase Firestore).';
        } catch (connErr) {
          const msg = connErr instanceof Error ? connErr.message : String(connErr);
          if (msg.includes('client is offline') || msg.includes('Failed to get document because the client is offline')) {
            status = 'offline';
            statusMessage = 'Sem conexão com o banco de dados Firebase (navegador offline ou rede escolar bloqueando o Firebase). Os resultados não serão simulados.';
          } else {
            // Permission denied on test/connection still confirms live network reachability to Firestore
            status = 'connected';
            statusMessage = 'Banco de dados conectado (Firebase Firestore).';
          }
        }
        return getStatus();
      } catch (err) {
        status = 'error';
        statusMessage = 'Não foi possível conectar ao banco de dados Firebase. Verifique a internet ou a configuração do Firebase.';
        console.error('Firebase init failed:', err);
        return getStatus();
      }
    })();
    return initPromise;
  }

  function getStatus() {
    return { status, connected: status === 'connected', message: statusMessage };
  }

  async function saveMissionResult(payload) {
    await init();
    if (!db || !fsMod || status !== 'connected') {
      return {
        ok: false,
        saved: false,
        error: statusMessage || 'Banco de dados não conectado. Configure o Firebase para salvar resultados.'
      };
    }

    const studentName = sanitizeStudentName(payload.studentName);
    const classRoom = sanitizeClassRoomDisplay(payload.classRoom);
    const classRoomNormalized = normalizeClassRoom(classRoom);
    if (!studentName || !classRoom || !classRoomNormalized) {
      return {
        ok: false,
        saved: false,
        error: 'Nome do aluno e turma são obrigatórios para salvar o resultado.'
      };
    }

    // Strict volumetric & schema sanitization matching firebase-blueprint.json & firestore.rules
    const totalQuestions = Math.max(1, Math.min(40, Math.round(Number(payload.totalQuestions) || 4)));
    const correctCount = Math.max(0, Math.min(totalQuestions, Math.round(Number(payload.correctCount) || 0)));
    const wrongCount = totalQuestions - correctCount;
    const accuracyPercent = Math.max(0, Math.min(100, Math.round((correctCount / totalQuestions) * 100)));
    const grade = Number(payload.grade) === 5 ? 5 : 4;
    const phaseNumber = Math.max(1, Math.min(10, Math.round(Number(payload.phaseNumber) || 1)));

    const completedPhases = Array.isArray(payload.completedPhases)
      ? [...new Set(payload.completedPhases.map(n => Math.round(Number(n))).filter(n => n >= 1 && n <= 10))].slice(0, 10)
      : [phaseNumber];

    const allowedSkills = new Set(Object.keys(SKILL_LABELS));
    const cleanSkills = {};
    if (payload.skillBreakdown && typeof payload.skillBreakdown === 'object') {
      for (const [k, v] of Object.entries(payload.skillBreakdown)) {
        if (allowedSkills.has(k) && v && typeof v === 'object') {
          cleanSkills[k] = {
            total: Math.max(0, Math.min(40, Math.round(Number(v.total) || 0))),
            correct: Math.max(0, Math.min(40, Math.round(Number(v.correct) || 0)))
          };
        }
      }
    }

    const medalsEarned = Array.isArray(payload.medalsEarned)
      ? payload.medalsEarned.map(m => String(m).slice(0, 40)).slice(0, 12)
      : [];

    const resultId = generateValidResultId();
    const docData = {
      studentName,
      classRoom,
      classRoomNormalized,
      grade,
      phaseNumber,
      completedPhasesCount: completedPhases.length,
      completedPhases,
      totalQuestions,
      correctCount,
      wrongCount,
      accuracyPercent,
      score: Math.max(0, Math.min(10000, Math.round(Number(payload.score) || 0))),
      stars: Math.max(1, Math.min(3, Math.round(Number(payload.stars) || 1))),
      durationSeconds: Math.max(0, Math.min(7200, Math.round(Number(payload.durationSeconds) || 0))),
      skillBreakdown: cleanSkills,
      medalsEarned,
      clientDateIso: new Date().toISOString().slice(0, 32),
      createdAt: fsMod.serverTimestamp()
    };

    const docPath = `mission_results/${resultId}`;
    try {
      await fsMod.setDoc(fsMod.doc(db, 'mission_results', resultId), docData);
      return { ok: true, saved: true, id: resultId, data: docData };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      } catch (wrapped) {
        return {
          ok: false,
          saved: false,
          error: 'Falha ao salvar no banco de dados Firebase. Verifique as regras ou a conexão de internet.',
          details: wrapped.message
        };
      }
    }
  }

  async function fetchResults({ classRoom = '', grade = null, studentName = '' } = {}) {
    await init();
    if (!db || !fsMod || status !== 'connected') {
      return { ok: false, records: [], error: statusMessage };
    }

    const path = 'mission_results';
    try {
      const constraints = [];
      const normClass = normalizeClassRoom(classRoom);
      if (normClass) {
        constraints.push(fsMod.where('classRoomNormalized', '==', normClass));
      }
      if (grade === 4 || grade === 5) {
        constraints.push(fsMod.where('grade', '==', grade));
      }
      constraints.push(fsMod.limit(150));

      const q = fsMod.query(fsMod.collection(db, path), ...constraints);
      const snap = await fsMod.getDocs(q);
      let records = snap.docs.map(d => ({ id: d.id, ...d.data() }));

      if (studentName && studentName.trim()) {
        const needle = studentName.trim().toLowerCase();
        records = records.filter(r => String(r.studentName || '').toLowerCase().includes(needle));
      }

      // Sort newest first using clientDateIso or server timestamp
      records.sort((a, b) => {
        const ta = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : Date.parse(a.clientDateIso || 0) || 0;
        const tb = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : Date.parse(b.clientDateIso || 0) || 0;
        return tb - ta;
      });

      return { ok: true, records };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        return {
          ok: false,
          records: [],
          error: 'Não foi possível consultar os resultados no banco de dados Firebase.',
          details: wrapped.message
        };
      }
    }
  }

  // Trigger connection test on boot
  if (typeof window !== 'undefined') {
    init();
  }

  return {
    init,
    getStatus,
    saveMissionResult,
    fetchResults
  };
}
