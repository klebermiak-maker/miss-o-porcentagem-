/**
 * TutorialController — Tutorial Interativo Guiado (4 Passos Práticos)
 * Permite ao aluno experimentar na prática:
 *  1. Tanques de energia 3D/2D em 10%, 25%, 50%, 75% e 100% em tempo real
 *  2. Mini-desafio prático de calibração (calibrar 50% de 100 litros com botões + / -)
 *  3. Mini-desafio de múltipla escolha + apresentação dos Modos Campanha e Turbo 3D
 *  4. Guia de ferramentas de apoio (Dica, Glossário, Voz, Alto Contraste, 3D/2D e Confetes)
 */

import { renderTankSvg } from './visuals.js';

const TUTORIAL_STORAGE_KEY = 'sala_tecnica_tutorial_completed_v1';

const PERCENT_DEMOS = [
  { pct: 10, name: '10% = Décima Parte (1/10)', tip: 'Divide o total por 10! Em 100 litros, 10% vale 10 litros.' },
  { pct: 25, name: '25% = Um Quarto (1/4)', tip: 'Divide o total por 4 (metade da metade)! Em 100 litros, 25% vale 25 litros.' },
  { pct: 50, name: '50% = Metade (1/2)', tip: 'Divide o total por 2! Em 100 litros, 50% vale 50 litros.' },
  { pct: 75, name: '75% = Três Quartos (3/4)', tip: 'Junta 3 partes de 25%! Em 100 litros, 75% vale 75 litros.' },
  { pct: 100, name: '100% = O Inteiro (1/1)', tip: 'É o tanque todinho cheio! Em 100 litros, 100% vale 100 litros.' }
];

export function createTutorialController({ overlay, audio, sceneProxy, setSpeakingUI, onClose }) {
  if (!overlay) {
    return { open() {}, close() {}, isOpen() { return false; }, getNarrationText() { return ''; } };
  }

  const elDots = document.getElementById('tut-step-dots');
  const elStepKicker = document.getElementById('tut-step-kicker');
  const elStepTitle = document.getElementById('tut-step-title');
  const elBody = document.getElementById('tut-step-body');
  const elBtnPrev = document.getElementById('btn-tut-prev');
  const elBtnNext = document.getElementById('btn-tut-next');
  const elBtnListen = document.getElementById('btn-tut-listen');
  const elBtnClose = document.getElementById('btn-close-tutorial');

  let stepIndex = 0;
  const TOTAL_STEPS = 4;

  // Interactive step states
  let demoPercent = 50;
  let testedPercents = new Set([50]);
  let calVal = 0;
  let calSolved = false;
  let calFeedback = '';
  let quizChoice = null;
  let quizSolved = false;

  const STEP_META = [
    {
      kicker: 'Passo 1 de 4 · Tanques de Energia',
      title: 'Toque nos botões para ver as porcentagens no tanque!',
      narration: () =>
        'Passo 1 de 4. Toque nos botões de 10, 25, 50, 75 e 100 por cento para ver o tanque encher e mudar de cor na hora!'
    },
    {
      kicker: 'Passo 2 de 4 · Prática de Calibração',
      title: 'Sua vez! Calibre o tanque para 50% de 100 litros',
      narration: () =>
        'Passo 2 de 4. Pratique calibrar o tanque! Um tanque tem 100 litros. Use os botões de mais e menos até chegar em 50 litros e clique em Confirmar Teste.'
    },
    {
      kicker: 'Passo 3 de 4 · Modos de Jogo e Desafios',
      title: 'Campanha (10 Fases) e Modo Turbo 3D',
      narration: () =>
        'Passo 3 de 4. Você pode jogar o Modo Campanha com 10 fases e 9 tipos de desafios, ou o Modo Extra Turbo 3D focado em tempo e precisão. Experimente responder a pergunta rápida na tela!'
    },
    {
      kicker: 'Passo 4 de 4 · Dicas, Acessibilidade e Medalhas',
      title: 'Tudo pronto para comandar a Sala Técnica!',
      narration: () =>
        'Passo 4 de 4. Sempre que precisar, use a Dica do Engenheiro, o Glossário Ilustrado, a leitura por voz, o Alto Contraste ou o botão 3D e 2D. Acerte 100 por cento da fase para disparar os confetes e a fanfarra!'
    }
  ];

  function renderStep1() {
    const activeDemo = PERCENT_DEMOS.find(d => d.pct === demoPercent) || PERCENT_DEMOS[2];
    const buttonsHtml = PERCENT_DEMOS.map(d => `
      <button type="button" class="tut-pct-btn ${d.pct === demoPercent ? 'active' : ''} ${testedPercents.has(d.pct) ? 'tested' : ''}" data-pct="${d.pct}">
        ${d.pct}%
      </button>
    `).join('');

    elBody.innerHTML = `
      <p class="tut-lead">
        Na <strong>Sala Técnica</strong>, cada porcentagem mostra quanto do tanque está cheio. Clique nos botões abaixo e observe tanto o medidor quanto o <strong>tanque 3D/2D ao fundo</strong>!
      </p>
      <div class="tut-interactive-split">
        <div class="tut-tank-preview">${renderTankSvg(demoPercent, `${demoPercent}% cheio`, false)}</div>
        <div class="tut-demo-controls">
          <div class="tut-pct-row" role="group" aria-label="Testar níveis de porcentagem">${buttonsHtml}</div>
          <div class="tut-callout">
            <div class="tut-callout-title">${activeDemo.name}</div>
            <div class="tut-callout-text">${activeDemo.tip}</div>
          </div>
          <div class="tut-progress-note">
            ${testedPercents.size >= 3 ? '✅ Ótimo! Você já explorou os níveis do tanque!' : `Experimente clicar em mais níveis (${testedPercents.size}/5 testados).`}
          </div>
        </div>
      </div>
    `;

    elBody.querySelectorAll('.tut-pct-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const pct = Number(btn.dataset.pct);
        demoPercent = pct;
        testedPercents.add(pct);
        audio.playFill(pct / 100);
        audio.playLaserZap(0.85 + (pct / 100) * 0.5);
        sceneProxy.setActiveTank(0);
        sceneProxy.setTankLevel(0, pct / 100, pct === 100);
        sceneProxy.fireLaserBeam(0, 0x38bdf8, 1);
        render();
      });
    });
  }

  function renderStep2() {
    const pct = Math.round((calVal / 100) * 100);
    elBody.innerHTML = `
      <p class="tut-lead">
        Experimente a calibração real! Este tanque comporta <strong>100 litros</strong>. Calibre exatamente <strong>50% (a metade)</strong> usando os botões abaixo e clique em <strong>Confirmar Teste</strong>:
      </p>
      <div class="tut-interactive-split">
        <div class="tut-tank-preview">${renderTankSvg(pct, `${calVal} L de 100 L`, false)}</div>
        <div class="tut-demo-controls">
          <div class="tut-cal-readout">
            <span>Nível atual:</span>
            <strong>${calVal} L (${pct}%)</strong>
          </div>
          <div class="tut-step-row">
            <button type="button" class="btn-step minus" data-step="-25">-25</button>
            <button type="button" class="btn-step minus" data-step="-5">-5</button>
            <button type="button" class="btn-step plus" data-step="5">+5</button>
            <button type="button" class="btn-step plus" data-step="25">+25</button>
          </div>
          <button type="button" id="tut-btn-cal-confirm" class="btn-primary btn-success" style="width: 100%; justify-content: center;">
            ${calSolved ? '✅ Calibração Perfeita!' : 'Confirmar Teste'}
          </button>
          ${calFeedback ? `<div class="tut-feedback ${calSolved ? 'ok' : 'hint'}">${calFeedback}</div>` : ''}
        </div>
      </div>
    `;

    elBody.querySelectorAll('[data-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        const step = Number(btn.dataset.step);
        const next = Math.max(0, Math.min(100, calVal + step));
        if (next !== calVal) {
          calVal = next;
          if (step > 0) audio.playFill(calVal / 100);
          else audio.playDrain(calVal / 100);
          audio.playLaserZap(0.9 + (calVal / 100) * 0.4);
          sceneProxy.setActiveTank(1);
          sceneProxy.setTankLevel(1, calVal / 100, false);
          sceneProxy.fireLaserBeam(1, step > 0 ? 0x38bdf8 : 0xf97316, 2);
          calFeedback = '';
          render();
        }
      });
    });

    const confirmBtn = document.getElementById('tut-btn-cal-confirm');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        audio.playEnergyShot(calVal / 100);
        if (calVal === 50) {
          calSolved = true;
          calFeedback = '🎉 Excelente! 50% de 100 litros é exatamente 50 litros (a metade)! Você já sabe calibrar tanques 3D!';
          audio.playSuccess();
          sceneProxy.setTankLevel(1, 0.5, true);
          sceneProxy.triggerSuccessEffect(1);
        } else if (calVal < 50) {
          calFeedback = `💡 Você colocou ${calVal} L — ainda está abaixo da metade! Dica: 100 ÷ 2 = 50 litros. Tente adicionar mais!`;
          audio.playHint();
        } else {
          calFeedback = `💡 Você colocou ${calVal} L — passou da metade! Dica: 100 ÷ 2 = 50 litros. Tente retirar um pouco!`;
          audio.playHint();
        }
        render();
      });
    }
  }

  function renderStep3() {
    const opts = ['1/2', '1/4', '1/10'];
    const optsHtml = opts.map(o => {
      let cls = 'tut-quiz-opt';
      if (quizChoice === o) cls += o === '1/4' ? ' correct' : ' wrong';
      else if (quizSolved && o === '1/4') cls += ' correct';
      return `<button type="button" class="${cls}" data-opt="${o}">${o}</button>`;
    }).join('');

    elBody.innerHTML = `
      <div class="tut-modes-grid">
        <div class="tut-mode-box">
          <div class="tut-mode-title">🗺️ Modo Campanha (10 Fases)</div>
          <p>40 questões exclusivas para o <strong>4º Ano</strong> e 40 para o <strong>5º Ano</strong>, com 9 formatos: Calibração, Gráficos, Compras e Descontos, Verdadeiro/Falso e Arrastar e Soltar!</p>
        </div>
        <div class="tut-mode-box turbo">
          <div class="tut-mode-title">⚡ Modo Extra: Tempo &amp; Precisão 3D</div>
          <p>6 calibrações cronometradas com <strong>bônus de velocidade</strong>, <strong>multiplicador de combo</strong> e atalhos de teclado (←/→ e Enter) para bater seu recorde!</p>
        </div>
      </div>

      <div class="tut-mini-quiz">
        <div class="tut-mini-quiz-q">🎯 Teste rápido! Qual fração representa <strong>25% (a quarta parte)</strong>?</div>
        <div class="tut-quiz-row">${optsHtml}</div>
        ${quizChoice ? `<div class="tut-feedback ${quizChoice === '1/4' ? 'ok' : 'hint'}">
          ${quizChoice === '1/4'
            ? '🎉 Acertou! 25% equivale a 1/4 (1 de 4 partes iguais). No jogo, errar nunca encerra a partida — você sempre recebe o passo a passo!'
            : '💡 Quase lá! 1/4 (um quarto) representa 25%, porque 100% ÷ 4 = 25%. Experimente clicar em 1/4!'}
        </div>` : ''}
      </div>
    `;

    elBody.querySelectorAll('.tut-quiz-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        const chosen = btn.dataset.opt;
        quizChoice = chosen;
        if (chosen === '1/4') {
          quizSolved = true;
          audio.playSuccess();
          sceneProxy.triggerSuccessEffect(2);
        } else {
          audio.playHint();
        }
        render();
      });
    });
  }

  function renderStep4() {
    elBody.innerHTML = `
      <p class="tut-lead">
        Conheça os recursos sempre disponíveis na barra superior e no painel durante qualquer missão:
      </p>
      <div class="tut-tips-grid">
        <div class="tut-tip-card">
          <span class="tut-tip-ico" aria-hidden="true">💡</span>
          <div><strong>Dica do Engenheiro:</strong> mostra um desenho visual de ajuda sem entregar a resposta pronta.</div>
        </div>
        <div class="tut-tip-card">
          <span class="tut-tip-ico" aria-hidden="true">📘</span>
          <div><strong>Glossário Ilustrado:</strong> revise 10%, 20%, 25%, 50%, 75% e 100% com exemplos interativos.</div>
        </div>
        <div class="tut-tip-card">
          <span class="tut-tip-ico" aria-hidden="true">♿</span>
          <div><strong>Acessibilidade &amp; Voz:</strong> leitura automática em português, Alto Contraste, Texto Grande e volume.</div>
        </div>
        <div class="tut-tip-card">
          <span class="tut-tip-ico" aria-hidden="true">🎉</span>
          <div><strong>100% = Chuva de Confetes:</strong> acerte todas as questões da fase para disparar confetes, fanfarra, aplausos e desbloquear medalhas!</div>
        </div>
      </div>
    `;
  }

  function render() {
    const meta = STEP_META[stepIndex];
    elStepKicker.textContent = meta.kicker;
    elStepTitle.textContent = meta.title;

    elDots.innerHTML = '';
    for (let i = 0; i < TOTAL_STEPS; i++) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = `tut-dot ${i === stepIndex ? 'active' : i < stepIndex ? 'done' : ''}`;
      dot.setAttribute('aria-label', `Ir para passo ${i + 1} de ${TOTAL_STEPS}`);
      dot.addEventListener('click', () => {
        audio.playClick();
        stepIndex = i;
        render();
      });
      elDots.appendChild(dot);
    }

    if (stepIndex === 0) renderStep1();
    else if (stepIndex === 1) renderStep2();
    else if (stepIndex === 2) renderStep3();
    else renderStep4();

    elBtnPrev.style.visibility = stepIndex === 0 ? 'hidden' : 'visible';
    elBtnNext.textContent = stepIndex === TOTAL_STEPS - 1
      ? '🚀 Entendi! Começar a Jogar'
      : 'Próximo Passo →';
  }

  function open(startAt = 0) {
    stepIndex = Math.max(0, Math.min(TOTAL_STEPS - 1, startAt));
    calVal = 0;
    calSolved = false;
    calFeedback = '';
    quizChoice = null;
    quizSolved = false;
    overlay.classList.remove('hidden');
    render();
    if (audio.isVoiceEnabled() && audio.isAutoReadEnabled()) {
      audio.speak(STEP_META[stepIndex].narration(), setSpeakingUI);
    }
  }

  function close() {
    overlay.classList.add('hidden');
    audio.stopSpeech();
    try { localStorage.setItem(TUTORIAL_STORAGE_KEY, '1'); } catch {}
    if (onClose) onClose();
  }

  function isOpen() {
    return !overlay.classList.contains('hidden');
  }

  function getNarrationText() {
    return STEP_META[stepIndex] ? STEP_META[stepIndex].narration() : '';
  }

  elBtnPrev.addEventListener('click', () => {
    if (stepIndex > 0) {
      audio.playClick();
      stepIndex -= 1;
      render();
    }
  });

  elBtnNext.addEventListener('click', () => {
    if (stepIndex < TOTAL_STEPS - 1) {
      audio.playClick();
      stepIndex += 1;
      render();
      if (audio.isVoiceEnabled() && audio.isAutoReadEnabled()) {
        audio.speak(STEP_META[stepIndex].narration(), setSpeakingUI);
      }
    } else {
      audio.playSuccess();
      close();
    }
  });

  elBtnListen.addEventListener('click', () => {
    audio.playClick();
    audio.speak(getNarrationText(), setSpeakingUI, true);
  });

  elBtnClose.addEventListener('click', () => {
    audio.playClick();
    close();
  });

  return { open, close, isOpen, getNarrationText };
}
