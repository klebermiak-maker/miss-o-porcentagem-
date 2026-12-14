/**
 * Banco Pedagógico — 5º Ano do Ensino Fundamental (BNCC EF05MA06)
 * 10 Fases x 4 Questões = 40 Questões exclusivas para o 5º Ano
 * Foco: porcentagens usuais (10%, 20%, 25%, 50%, 75%, 100%), cálculo de porcentagens,
 * descontos, acréscimos, dinheiro, interpretação de gráficos, frações e problemas contextualizados.
 */

export const PHASES_5ANO = [
  { phase: 1, title: 'Fase 1: Porcentagens Notáveis', theme: '10%, 25%, 50%, 75% e 100%' },
  { phase: 2, title: 'Fase 2: Frações em Ação', theme: 'Equivalência EF05MA06 (1/10, 1/5, 1/4, 1/2, 3/4)' },
  { phase: 3, title: 'Fase 3: Dominando os 20% e 75%', theme: 'Cálculo com múltiplos exatos' },
  { phase: 4, title: 'Fase 4: Compras com Desconto', theme: 'Economizando nas lojas com %' },
  { phase: 5, title: 'Fase 5: Acréscimos e Reajustes', theme: 'Somando porcentagens no preço' },
  { phase: 6, title: 'Fase 6: Finanças e Dinheiro', theme: 'Mesada, troco e economia em R$' },
  { phase: 7, title: 'Fase 7: Análise de Gráficos', theme: 'Interpretando setores e barras' },
  { phase: 8, title: 'Fase 8: Comparações Estratégicas', theme: 'Comparando porcentagens de totais diferentes' },
  { phase: 9, title: 'Fase 9: Problemas do Cotidiano', theme: 'Esportes, escola, viagens e energia' },
  { phase: 10, title: 'Fase 10: Engenharia Suprema EF05MA06', theme: 'Desafio completo do 5º Ano' }
];

export const QUESTIONS_5ANO = [
  /* ===================== FASE 1: Porcentagens Notáveis ===================== */
  {
    id: '5a_f1_q1', grade: 5, phase: 1, type: 'calibrate', skill: 'quantidades',
    tankPercent: 25, total: 80, targetValue: 20, unit: 'kWh', shortUnit: 'kWh', steps: [-10, -5, 5, 10],
    prompt: 'A bateria do servidor tem capacidade de <strong>80 kWh</strong>. Precisamos carregar <strong>25% (um quarto)</strong> agora. Calibre o tanque!',
    correctAnswerText: '20 kWh',
    explanation: '25% de 80 kWh é 20 kWh, pois 80 ÷ 4 = 20.',
    stepByStep: ['1. 25% equivale à quarta parte (1/4).', '2. Divida 80 por 4: 80 ÷ 4 = 20.', '3. Calibre o tanque para 20 kWh.'],
    hint: { percent: 25, total: 80, unit: 'kWh' }
  },
  {
    id: '5a_f1_q2', grade: 5, phase: 1, type: 'choice', skill: 'calculo',
    tankPercent: 75, visual: { kind: 'tank', percent: 75, label: '75% de 80 L' },
    prompt: 'O tanque de resfriamento comporta <strong>80 litros</strong> e está com <strong>75%</strong> de carga. Quantos litros há nele?',
    options: ['60 litros', '20 litros', '40 litros', '75 litros'],
    correct: '60 litros',
    explanation: '25% de 80 é 20; então 75% (3 partes de 20) é 60 litros!',
    stepByStep: ['1. Primeiro encontre 25% (um quarto): 80 ÷ 4 = 20.', '2. Como 75% são 3 quartos, multiplique por 3: 20 × 3 = 60.', '3. Há 60 litros no tanque.'],
    hint: { percent: 75, total: 80, unit: 'litros' }
  },
  {
    id: '5a_f1_q3', grade: 5, phase: 1, type: 'visual_match', skill: 'visual',
    tankPercent: 75, visual: { kind: 'pie', parts: 4, filled: 3, color: '#10b981', label: '3 de 4 partes' },
    prompt: 'O círculo de energia tem <strong>4 partes iguais</strong> e <strong>3 partes</strong> estão ligadas. Qual porcentagem está ativa?',
    options: ['75%', '25%', '50%', '80%'],
    correct: '75%',
    explanation: '3 de 4 partes iguais (3/4) equivale exatamente a 75%!',
    stepByStep: ['1. Cada 1/4 do círculo vale 25%.', '2. Temos 3 partes coloridas: 25% + 25% + 25%.', '3. Total: 75%.'],
    hint: { percent: 75 }
  },
  {
    id: '5a_f1_q4', grade: 5, phase: 1, type: 'true_false', skill: 'calculo',
    tankPercent: 10, visual: { kind: 'bar', percent: 10, total: 120, partLabel: '12 L', totalLabel: '120 L' },
    prompt: 'Verdadeiro ou Falso: <strong>10% de 120 litros</strong> corresponde exatamente a <strong>12 litros</strong>.',
    options: ['Verdadeiro', 'Falso'],
    correct: 'Verdadeiro',
    explanation: 'Verdadeiro! 120 ÷ 10 = 12 litros.',
    stepByStep: ['1. Para calcular 10%, dividimos o valor por 10.', '2. 120 ÷ 10 = 12.', '3. Portanto, a afirmação é Verdadeira!'],
    hint: { percent: 10, total: 120, unit: 'litros' }
  },

  /* ===================== FASE 2: Frações em Ação ===================== */
  {
    id: '5a_f2_q1', grade: 5, phase: 2, type: 'drag_drop', skill: 'fracoes',
    tankPercent: 75,
    prompt: 'Arraste (ou toque) cada fração para a porcentagem correspondente (BNCC EF05MA06):',
    pairs: [
      { item: '3/4', target: '75%' },
      { item: '1/4', target: '25%' },
      { item: '1/5', target: '20%' }
    ],
    explanation: '3/4 = 75%, 1/4 = 25% e 1/5 = 20% (pois 100 ÷ 5 = 20)!',
    stepByStep: ['1. 1/4 = 100% ÷ 4 = 25%.', '2. 3/4 = 3 × 25% = 75%.', '3. 1/5 = 100% ÷ 5 = 20%.'],
    hint: { percent: 75 }
  },
  {
    id: '5a_f2_q2', grade: 5, phase: 2, type: 'choice', skill: 'fracoes',
    tankPercent: 20, visual: { kind: 'pie', parts: 5, filled: 1, color: '#0ea5e9', label: '1 de 5 partes (1/5)' },
    prompt: 'Um tanque foi dividido em <strong>5 partes iguais</strong> e enchemos <strong>1 parte (1/5)</strong>. Qual porcentagem representa 1/5?',
    options: ['20%', '25%', '10%', '50%'],
    correct: '20%',
    explanation: '100% dividido em 5 partes iguais dá 20% para cada parte!',
    stepByStep: ['1. O tanque completo vale 100%.', '2. Divida 100% em 5 partes iguais: 100 ÷ 5 = 20%.', '3. Logo, 1/5 = 20%.'],
    hint: { percent: 20 }
  },
  {
    id: '5a_f2_q3', grade: 5, phase: 2, type: 'complete', skill: 'fracoes',
    tankPercent: 75, visual: { kind: 'bar', percent: 75, total: 100, partLabel: '3/4', totalLabel: '4/4' },
    prompt: 'Quando um reservatório atinge <strong>75%</strong> da capacidade, ele está com a fração <span class="blank-slot">___</span> preenchida.',
    options: ['3/4', '1/4', '1/2', '1/5'],
    correct: '3/4',
    explanation: '75% equivale a 3 quartos (3/4), pois 3 × 25% = 75%.',
    stepByStep: ['1. 25% equivale a 1/4.', '2. 75% é o triplo de 25% (25 + 25 + 25).', '3. Portanto, 75% = 3/4.'],
    hint: { percent: 75 }
  },
  {
    id: '5a_f2_q4', grade: 5, phase: 2, type: 'true_false', skill: 'fracoes',
    tankPercent: 50, visual: { kind: 'grid', totalCells: 10, filledCells: 5, label: '5/10 = 50%' },
    prompt: 'Verdadeiro ou Falso: A fração <strong>5/10</strong> representa a mesma porcentagem que <strong>1/2 (50%)</strong>.',
    options: ['Verdadeiro', 'Falso'],
    correct: 'Verdadeiro',
    explanation: 'Verdadeiro! 5 é metade de 10, então 5/10 = 1/2 = 50%!',
    stepByStep: ['1. Cada 1/10 vale 10%.', '2. Então 5/10 vale 5 × 10% = 50%.', '3. Como 1/2 também vale 50%, a frase é Verdadeira!'],
    hint: { percent: 50 }
  },

  /* ===================== FASE 3: Dominando os 20% e 75% ===================== */
  {
    id: '5a_f3_q1', grade: 5, phase: 3, type: 'calibrate', skill: 'quantidades',
    tankPercent: 20, total: 100, targetValue: 20, unit: 'litros', shortUnit: 'L', steps: [-10, -5, 5, 10],
    prompt: 'O circuito reserva comporta <strong>100 litros</strong>. Calibre o tanque para exatamente <strong>20%</strong> da capacidade!',
    correctAnswerText: '20 litros',
    explanation: '20% de 100 litros é 20 litros (o dobro de 10%).',
    stepByStep: ['1. 10% de 100 é 10.', '2. 20% é o dobro de 10%: 2 × 10 = 20.', '3. Ajuste o tanque em 20 litros.'],
    hint: { percent: 20, total: 100, unit: 'litros' }
  },
  {
    id: '5a_f3_q2', grade: 5, phase: 3, type: 'choice', skill: 'calculo',
    tankPercent: 20, visual: { kind: 'bar', percent: 20, total: 150, partLabel: '?', totalLabel: '150 kWh' },
    prompt: 'Uma turbina eólica gerou <strong>150 kWh</strong>. Quanto representa <strong>20%</strong> dessa energia?',
    options: ['30 kWh', '15 kWh', '75 kWh', '20 kWh'],
    correct: '30 kWh',
    explanation: '10% de 150 é 15; então 20% (o dobro) é 30 kWh!',
    stepByStep: ['1. Ache 10% de 150 dividindo por 10: 150 ÷ 10 = 15.', '2. Como 20% é o dobro de 10%, faça 15 × 2 = 30.', '3. Resposta: 30 kWh.'],
    hint: { percent: 20, total: 150, unit: 'kWh' }
  },
  {
    id: '5a_f3_q3', grade: 5, phase: 3, type: 'calibrate', skill: 'quantidades',
    tankPercent: 75, total: 120, targetValue: 90, unit: 'kWh', shortUnit: 'kWh', steps: [-20, -10, 10, 20],
    prompt: 'O gerador de dados comporta <strong>120 kWh</strong>. Precisamos de <strong>75% (três quartos)</strong> da carga total. Calibre o tanque!',
    correctAnswerText: '90 kWh',
    explanation: '1/4 de 120 é 30; então 3/4 (75%) é 3 × 30 = 90 kWh!',
    stepByStep: ['1. Divida 120 por 4 para achar 25%: 120 ÷ 4 = 30.', '2. Multiplique por 3 para ter 75%: 30 × 3 = 90.', '3. Calibre o tanque para 90 kWh.'],
    hint: { percent: 75, total: 120, unit: 'kWh' }
  },
  {
    id: '5a_f3_q4', grade: 5, phase: 3, type: 'choice', skill: 'calculo',
    tankPercent: 75, visual: { kind: 'tank', percent: 75, label: '75% de 400 kWh' },
    prompt: 'O banco de baterias suporta <strong>400 kWh</strong>. Se carregarmos <strong>75%</strong> dele, quantos kWh teremos?',
    options: ['300 kWh', '100 kWh', '200 kWh', '350 kWh'],
    correct: '300 kWh',
    explanation: '25% de 400 é 100; portanto 75% (3 × 100) é 300 kWh!',
    stepByStep: ['1. Encontre 25% de 400: 400 ÷ 4 = 100.', '2. Multiplique por 3 para achar 75%: 100 × 3 = 300.', '3. Teremos 300 kWh disponíveis.'],
    hint: { percent: 75, total: 400, unit: 'kWh' }
  },

  /* ===================== FASE 4: Compras com Desconto ===================== */
  {
    id: '5a_f4_q1', grade: 5, phase: 4, type: 'shopping', skill: 'descontos',
    tankPercent: 25,
    visual: { kind: 'pricetag', itemName: 'Tênis Esportivo', price: 120, badge: '-25% OFF', badgeType: 'discount' },
    prompt: 'Um tênis custa <strong>R$ 120</strong> e está com <strong>25% de desconto</strong>. Qual será o preço com desconto?',
    options: ['R$ 90', 'R$ 30', 'R$ 95', 'R$ 100'],
    correct: 'R$ 90',
    explanation: '25% de R$ 120 é R$ 30 de desconto. Pagando com desconto: 120 − 30 = R$ 90!',
    stepByStep: ['1. Calcule 25% de 120: 120 ÷ 4 = R$ 30 de desconto.', '2. Subtraia o desconto do preço original: 120 − 30 = 90.', '3. O tênis custará R$ 90.'],
    hint: { percent: 25, total: 120, unit: 'reais' }
  },
  {
    id: '5a_f4_q2', grade: 5, phase: 4, type: 'shopping', skill: 'descontos',
    tankPercent: 20,
    visual: { kind: 'pricetag', itemName: 'Fone de Ouvido', price: 80, badge: '-20% OFF', badgeType: 'discount' },
    prompt: 'Um fone custa <strong>R$ 80</strong> e tem <strong>20% de desconto</strong>. Quanto você vai pagar por ele?',
    options: ['R$ 64', 'R$ 16', 'R$ 60', 'R$ 72'],
    correct: 'R$ 64',
    explanation: '10% de 80 é 8, então 20% é R$ 16. Preço final: 80 − 16 = R$ 64!',
    stepByStep: ['1. Ache 10% de 80: 80 ÷ 10 = R$ 8.', '2. Dobre para achar 20%: 8 × 2 = R$ 16 de desconto.', '3. Subtraia: 80 − 16 = R$ 64.'],
    hint: { percent: 20, total: 80, unit: 'reais' }
  },
  {
    id: '5a_f4_q3', grade: 5, phase: 4, type: 'shopping', skill: 'descontos',
    tankPercent: 10,
    visual: { kind: 'pricetag', itemName: 'Bicicleta Infantil', price: 400, badge: '-10% OFF', badgeType: 'discount' },
    prompt: 'Uma bicicleta de <strong>R$ 400</strong> está em promoção com <strong>10% de desconto</strong>. Qual o valor final?',
    options: ['R$ 360', 'R$ 40', 'R$ 390', 'R$ 350'],
    correct: 'R$ 360',
    explanation: '10% de R$ 400 é R$ 40. Subtraindo: 400 − 40 = R$ 360!',
    stepByStep: ['1. Calcule 10% de 400: 400 ÷ 10 = R$ 40.', '2. Retire o desconto: 400 − 40 = 360.', '3. O valor final é R$ 360.'],
    hint: { percent: 10, total: 400, unit: 'reais' }
  },
  {
    id: '5a_f4_q4', grade: 5, phase: 4, type: 'shopping', skill: 'descontos',
    tankPercent: 50,
    visual: { kind: 'pricetag', itemName: 'Kit de Robótica', price: 160, badge: '-50% OFF', badgeType: 'discount' },
    prompt: 'Na liquidação, um kit de robótica de <strong>R$ 160</strong> recebeu <strong>50% de desconto</strong>. Quanto custa agora?',
    options: ['R$ 80', 'R$ 40', 'R$ 110', 'R$ 120'],
    correct: 'R$ 80',
    explanation: '50% é metade! Metade de R$ 160 é R$ 80.',
    stepByStep: ['1. 50% de desconto significa pagar exatamente a metade.', '2. Divida 160 por 2: 160 ÷ 2 = 80.', '3. Agora o kit custa R$ 80.'],
    hint: { percent: 50, total: 160, unit: 'reais' }
  },

  /* ===================== FASE 5: Acréscimos e Reajustes ===================== */
  {
    id: '5a_f5_q1', grade: 5, phase: 5, type: 'shopping', skill: 'acrescimos',
    tankPercent: 10,
    visual: { kind: 'pricetag', itemName: 'Ingresso do Parque', price: 60, badge: '+10% REAJUSTE', badgeType: 'markup' },
    prompt: 'O ingresso do parque custava <strong>R$ 60</strong> e teve um <strong>acréscimo de 10%</strong>. Qual passou a ser o preço?',
    options: ['R$ 66', 'R$ 54', 'R$ 70', 'R$ 62'],
    correct: 'R$ 66',
    explanation: '10% de R$ 60 é R$ 6. Somando o acréscimo: 60 + 6 = R$ 66!',
    stepByStep: ['1. Calcule 10% de 60: 60 ÷ 10 = R$ 6.', '2. Acréscimo significa adicionar: 60 + 6 = 66.', '3. O ingresso passou a custar R$ 66.'],
    hint: { percent: 10, total: 60, unit: 'reais' }
  },
  {
    id: '5a_f5_q2', grade: 5, phase: 5, type: 'shopping', skill: 'acrescimos',
    tankPercent: 25,
    visual: { kind: 'pricetag', itemName: 'Skate Profissional', price: 200, badge: '+25% EXTRA', badgeType: 'markup' },
    prompt: 'Um skate custava <strong>R$ 200</strong> e recebeu um <strong>acréscimo de 25%</strong> por vir com capacete. Qual é o valor total?',
    options: ['R$ 250', 'R$ 150', 'R$ 225', 'R$ 240'],
    correct: 'R$ 250',
    explanation: '25% de R$ 200 é R$ 50. Somando: 200 + 50 = R$ 250!',
    stepByStep: ['1. Ache 25% de 200: 200 ÷ 4 = R$ 50.', '2. Some ao preço inicial: 200 + 50 = 250.', '3. O valor total é R$ 250.'],
    hint: { percent: 25, total: 200, unit: 'reais' }
  },
  {
    id: '5a_f5_q3', grade: 5, phase: 5, type: 'shopping', skill: 'acrescimos',
    tankPercent: 20,
    visual: { kind: 'pricetag', itemName: 'Assinatura de Jogos', price: 50, badge: '+20% NOVO PLANO', badgeType: 'markup' },
    prompt: 'Um plano custava <strong>R$ 50</strong> e teve <strong>acréscimo de 20%</strong>. Qual é o novo valor mensal?',
    options: ['R$ 60', 'R$ 40', 'R$ 70', 'R$ 55'],
    correct: 'R$ 60',
    explanation: '10% de 50 é 5, então 20% é R$ 10. Somando: 50 + 10 = R$ 60!',
    stepByStep: ['1. Calcule 10% de 50: 50 ÷ 10 = R$ 5.', '2. Dobre para achar 20%: 5 × 2 = R$ 10.', '3. Some ao preço: 50 + 10 = R$ 60.'],
    hint: { percent: 20, total: 50, unit: 'reais' }
  },
  {
    id: '5a_f5_q4', grade: 5, phase: 5, type: 'true_false', skill: 'acrescimos',
    tankPercent: 10,
    visual: { kind: 'pricetag', itemName: 'Caderno Capa Dura', price: 40, badge: '+25%', badgeType: 'markup' },
    prompt: 'Verdadeiro ou Falso: Se um caderno de <strong>R$ 40</strong> tiver <strong>acréscimo de 25%</strong>, o novo preço será <strong>R$ 50</strong>.',
    options: ['Verdadeiro', 'Falso'],
    correct: 'Verdadeiro',
    explanation: 'Verdadeiro! 25% de 40 é 10, e 40 + 10 = R$ 50!',
    stepByStep: ['1. 25% de 40 = 40 ÷ 4 = R$ 10.', '2. Somando o acréscimo: 40 + 10 = R$ 50.', '3. A frase está correta: Verdadeiro!'],
    hint: { percent: 25, total: 40, unit: 'reais' }
  },

  /* ===================== FASE 6: Finanças e Dinheiro ===================== */
  {
    id: '5a_f6_q1', grade: 5, phase: 6, type: 'shopping', skill: 'dinheiro',
    tankPercent: 75,
    visual: { kind: 'money', amount: 80, percent: 75, mode: 'part', itemName: 'Cofrinho de Viagem', coins: [50, 20, 10] },
    prompt: 'Clara juntou <strong>R$ 80</strong> e já separou <strong>75%</strong> desse dinheiro para a excursão. Quanto ela separou?',
    options: ['R$ 60', 'R$ 20', 'R$ 40', 'R$ 75'],
    correct: 'R$ 60',
    explanation: '25% de R$ 80 é R$ 20, logo 75% (3 × 20) é R$ 60!',
    stepByStep: ['1. Ache 25% de 80: 80 ÷ 4 = R$ 20.', '2. Multiplique por 3 para obter 75%: 20 × 3 = R$ 60.', '3. Clara separou R$ 60.'],
    hint: { percent: 75, total: 80, unit: 'reais' }
  },
  {
    id: '5a_f6_q2', grade: 5, phase: 6, type: 'shopping', skill: 'dinheiro',
    tankPercent: 20,
    visual: { kind: 'money', amount: 200, percent: 20, mode: 'part', itemName: 'Poupança do Ano', coins: [100, 100] },
    prompt: 'Gabriel economizou <strong>R$ 200</strong> e usou <strong>20%</strong> para comprar um livro. Quanto sobrou no cofrinho?',
    options: ['R$ 160', 'R$ 40', 'R$ 180', 'R$ 150'],
    correct: 'R$ 160',
    explanation: '20% de R$ 200 é R$ 40 (gasto). Sobrou: 200 − 40 = R$ 160!',
    stepByStep: ['1. Calcule 10% de 200 = R$ 20; então 20% = R$ 40.', '2. Atenção: a pergunta quer saber quanto SOBROU!', '3. Subtraia o gasto: 200 − 40 = R$ 160.'],
    hint: { percent: 20, total: 200, unit: 'reais' }
  },
  {
    id: '5a_f6_q3', grade: 5, phase: 6, type: 'complete', skill: 'dinheiro',
    tankPercent: 25,
    visual: { kind: 'money', amount: 120, percent: 25, mode: 'part', itemName: 'Prêmio da Gincana', coins: [100, 20] },
    prompt: 'A turma arrecadou <strong>R$ 120</strong> na gincana e doou <strong>25%</strong> para o abrigo de animais. A doação foi de <span class="blank-slot">___</span>.',
    options: ['R$ 30', 'R$ 40', 'R$ 60', 'R$ 25'],
    correct: 'R$ 30',
    explanation: '25% de R$ 120 é R$ 30 (120 ÷ 4 = 30).',
    stepByStep: ['1. 25% representa 1 quarto (dividir por 4).', '2. 120 ÷ 4 = 30.', '3. A doação foi de R$ 30.'],
    hint: { percent: 25, total: 120, unit: 'reais' }
  },
  {
    id: '5a_f6_q4', grade: 5, phase: 6, type: 'choice', skill: 'dinheiro',
    tankPercent: 50,
    visual: { kind: 'money', amount: 100, percent: 50, mode: 'part', itemName: 'Feira de Ciências', coins: [50, 50] },
    prompt: 'Mariana tinha <strong>R$ 100</strong>. Gastou <strong>25%</strong> no lanche e <strong>25%</strong> em adesivos. Quanto dinheiro ainda sobrou?',
    options: ['R$ 50', 'R$ 25', 'R$ 75', 'R$ 40'],
    correct: 'R$ 50',
    explanation: 'Ela gastou 25% + 25% = 50% (R$ 50). Logo, sobraram outros 50% = R$ 50!',
    stepByStep: ['1. Some as porcentagens gastas: 25% + 25% = 50%.', '2. 50% de R$ 100 é R$ 50 gastos.', '3. Sobrou: 100 − 50 = R$ 50.'],
    hint: { percent: 50, total: 100, unit: 'reais' }
  },

  /* ===================== FASE 7: Análise de Gráficos ===================== */
  {
    id: '5a_f7_q1', grade: 5, phase: 7, type: 'chart', skill: 'graficos',
    tankPercent: 25,
    visual: {
      kind: 'piechart',
      title: 'Transporte dos 80 Alunos do 5º Ano',
      slices: [
        { label: 'A pé 50%', percent: 50, color: '#10b981' },
        { label: 'Ônibus 25%', percent: 25, color: '#2563eb' },
        { label: 'Carro 25%', percent: 25, color: '#f59e0b' }
      ]
    },
    prompt: 'O gráfico mostra como <strong>80 alunos</strong> vão à escola. Quantos alunos vão de <strong>Ônibus (25%)</strong>?',
    options: ['20 alunos', '40 alunos', '25 alunos', '10 alunos'],
    correct: '20 alunos',
    explanation: '25% de 80 alunos é 80 ÷ 4 = 20 alunos!',
    stepByStep: ['1. No gráfico, Ônibus representa 25%.', '2. 25% é um quarto do total de 80 alunos.', '3. 80 ÷ 4 = 20 alunos.'],
    hint: { percent: 25, total: 80, unit: 'alunos' }
  },
  {
    id: '5a_f7_q2', grade: 5, phase: 7, type: 'chart', skill: 'graficos',
    tankPercent: 75,
    visual: {
      kind: 'barchart',
      title: 'Energia Limpa na Cidade (200 MWh)',
      bars: [
        { label: 'Solar', value: 50, color: '#f59e0b' },
        { label: 'Eólica', value: 25, color: '#06b6d4' },
        { label: 'Outras', value: 25, color: '#64748b' }
      ]
    },
    prompt: 'Do total de <strong>200 MWh</strong>, qual é a soma das energias <strong>Solar (50%) + Eólica (25%)</strong> em MWh?',
    options: ['150 MWh', '100 MWh', '50 MWh', '75 MWh'],
    correct: '150 MWh',
    explanation: '50% + 25% = 75%. E 75% de 200 MWh é 150 MWh!',
    stepByStep: ['1. Junte as porcentagens: 50% + 25% = 75%.', '2. 25% de 200 = 50 MWh.', '3. 75% = 3 × 50 = 150 MWh.'],
    hint: { percent: 75, total: 200, unit: 'MWh' }
  },
  {
    id: '5a_f7_q3', grade: 5, phase: 7, type: 'chart', skill: 'graficos',
    tankPercent: 20,
    visual: {
      kind: 'barchart',
      title: 'Reciclagem na Escola (50 kg)',
      bars: [
        { label: 'Papel', value: 50, color: '#2563eb' },
        { label: 'Plástico', value: 30, color: '#ef4444' },
        { label: 'Metal', value: 20, color: '#10b981' }
      ]
    },
    prompt: 'A escola reciclou <strong>50 kg</strong> no mês. Segundo o gráfico, quantos quilos de <strong>Metal (20%)</strong> foram reciclados?',
    options: ['10 kg', '20 kg', '25 kg', '5 kg'],
    correct: '10 kg',
    explanation: '10% de 50 kg é 5 kg; então 20% é 10 kg!',
    stepByStep: ['1. Metal aparece no gráfico com 20%.', '2. 10% de 50 = 5 kg.', '3. 20% é o dobro: 2 × 5 = 10 kg.'],
    hint: { percent: 20, total: 50, unit: 'kg' }
  },
  {
    id: '5a_f7_q4', grade: 5, phase: 7, type: 'chart', skill: 'graficos',
    tankPercent: 100,
    visual: {
      kind: 'piechart',
      title: 'Pesquisa da Biblioteca (100%)',
      slices: [
        { label: 'Quadrinhos 50%', percent: 50, color: '#ec4899' },
        { label: 'Ciências 20%', percent: 20, color: '#0ea5e9' },
        { label: 'Mistério ?%', percent: 30, color: '#a855f7' }
      ]
    },
    prompt: 'O gráfico inteiro soma <strong>100%</strong>. Se Quadrinhos tem <strong>50%</strong> e Ciências tem <strong>20%</strong>, qual porcentagem falta para Mistério?',
    options: ['30%', '20%', '40%', '10%'],
    correct: '30%',
    explanation: '50% + 20% = 70%. Para completar 100%, faltam 30%!',
    stepByStep: ['1. Um gráfico de setores completo sempre soma 100%.', '2. Some as fatias conhecidas: 50% + 20% = 70%.', '3. Calcule o que falta: 100% − 70% = 30%.'],
    hint: { percent: 100 }
  },

  /* ===================== FASE 8: Comparações Estratégicas ===================== */
  {
    id: '5a_f8_q1', grade: 5, phase: 8, type: 'compare', skill: 'comparacao',
    tankPercent: 25,
    visual: { kind: 'compare', left: { label: '50% de 40', pct: 50, sub: 'Tanque Alfa' }, right: { label: '25% de 100', pct: 25, sub: 'Tanque Beta' } },
    prompt: 'Qual quantidade é <strong>MAIOR</strong>: <strong>50% de 40</strong> ou <strong>25% de 100</strong>?',
    options: ['25% de 100 (vale 25)', '50% de 40 (vale 20)', 'São iguais'],
    correct: '25% de 100 (vale 25)',
    explanation: '50% de 40 é 20, enquanto 25% de 100 é 25. Logo, 25% de 100 é maior!',
    stepByStep: ['1. Calcule 50% de 40: 40 ÷ 2 = 20.', '2. Calcule 25% de 100: 100 ÷ 4 = 25.', '3. Como 25 > 20, 25% de 100 é maior!'],
    hint: { percent: 25, total: 100, unit: 'unidades' }
  },
  {
    id: '5a_f8_q2', grade: 5, phase: 8, type: 'compare', skill: 'comparacao',
    tankPercent: 75,
    visual: { kind: 'compare', left: { label: '75% de 40', pct: 75, sub: 'Reserva A' }, right: { label: '50% de 60', pct: 50, sub: 'Reserva B' } },
    prompt: 'Compare <strong>75% de 40</strong> e <strong>50% de 60</strong>. O que é verdade?',
    options: ['São iguais (30 cada)', '75% de 40 é maior', '50% de 60 é maior'],
    correct: 'São iguais (30 cada)',
    explanation: '75% de 40 é 30, e 50% de 60 também é 30!',
    stepByStep: ['1. 25% de 40 é 10; então 75% de 40 = 3 × 10 = 30.', '2. 50% de 60 = 60 ÷ 2 = 30.', '3. Ambos resultam em 30!'],
    hint: { percent: 75, total: 40, unit: 'unidades' }
  },
  {
    id: '5a_f8_q3', grade: 5, phase: 8, type: 'drag_drop', skill: 'comparacao',
    tankPercent: 50,
    prompt: 'Associe cada expressão ao seu resultado exato:',
    pairs: [
      { item: '20% de 100', target: '20' },
      { item: '75% de 20', target: '15' },
      { item: '25% de 200', target: '50' }
    ],
    explanation: '20% de 100 = 20; 75% de 20 = 15; e 25% de 200 = 50!',
    stepByStep: ['1. 20% de 100 = 20.', '2. 25% de 20 = 5, logo 75% = 3 × 5 = 15.', '3. 25% de 200 = 200 ÷ 4 = 50.'],
    hint: { percent: 25, total: 200, unit: 'unidades' }
  },
  {
    id: '5a_f8_q4', grade: 5, phase: 8, type: 'true_false', skill: 'comparacao',
    tankPercent: 20,
    visual: { kind: 'compare', left: { label: '20% de 50', pct: 20, sub: 'Loja 1' }, right: { label: '10% de 100', pct: 10, sub: 'Loja 2' } },
    prompt: 'Verdadeiro ou Falso: Um desconto de <strong>20% em R$ 50</strong> economiza o mesmo valor que <strong>10% em R$ 100</strong>.',
    options: ['Verdadeiro', 'Falso'],
    correct: 'Verdadeiro',
    explanation: 'Verdadeiro! 20% de 50 é R$ 10, e 10% de 100 também é R$ 10!',
    stepByStep: ['1. 10% de 50 = 5 → 20% de 50 = R$ 10.', '2. 10% de 100 = 100 ÷ 10 = R$ 10.', '3. Os dois descontos valem R$ 10: Verdadeiro!'],
    hint: { percent: 20, total: 50, unit: 'reais' }
  },

  /* ===================== FASE 9: Problemas do Cotidiano ===================== */
  {
    id: '5a_f9_q1', grade: 5, phase: 9, type: 'choice', skill: 'problemas',
    tankPercent: 75, visual: { kind: 'bar', percent: 75, total: 40, partLabel: '75% feitos', totalLabel: '40 páginas' },
    prompt: 'Um livro tem <strong>40 páginas</strong> e Tiago já leu <strong>75%</strong>. Quantas páginas ainda <strong>faltam</strong> para terminar?',
    options: ['10 páginas', '30 páginas', '20 páginas', '15 páginas'],
    correct: '10 páginas',
    explanation: 'Se ele leu 75%, faltam 25% (1 quarto). 25% de 40 é 10 páginas!',
    stepByStep: ['1. O livro inteiro é 100%. Se leu 75%, faltam 100% − 75% = 25%.', '2. Calcule 25% de 40: 40 ÷ 4 = 10.', '3. Ainda faltam 10 páginas.'],
    hint: { percent: 25, total: 40, unit: 'páginas' }
  },
  {
    id: '5a_f9_q2', grade: 5, phase: 9, type: 'choice', skill: 'cotidiano',
    tankPercent: 25, visual: { kind: 'tank', percent: 25, label: 'Bateria do Celular' },
    prompt: 'A bateria de um tablet dura <strong>20 horas</strong> com 100% de carga. Se está marcando <strong>25%</strong>, quantas horas ainda dura?',
    options: ['5 horas', '10 horas', '4 horas', '15 horas'],
    correct: '5 horas',
    explanation: '25% de 20 horas é um quarto de 20: 20 ÷ 4 = 5 horas!',
    stepByStep: ['1. 25% significa dividir por 4.', '2. 20 ÷ 4 = 5 horas.', '3. A bateria ainda dura 5 horas.'],
    hint: { percent: 25, total: 20, unit: 'horas' }
  },
  {
    id: '5a_f9_q3', grade: 5, phase: 9, type: 'complete', skill: 'cotidiano',
    tankPercent: 20, visual: { kind: 'bar', percent: 20, total: 250, partLabel: '20% percorridos', totalLabel: '250 km' },
    prompt: 'Numa viagem de <strong>250 km</strong>, o carro já percorreu <strong>20%</strong> da estrada, o que equivale a <span class="blank-slot">___</span> km.',
    options: ['50', '25', '75', '100'],
    correct: '50',
    explanation: '10% de 250 km é 25 km; então 20% é o dobro: 50 km!',
    stepByStep: ['1. Encontre 10% de 250: 250 ÷ 10 = 25 km.', '2. Dobre para achar 20%: 25 × 2 = 50 km.', '3. O carro percorreu 50 km.'],
    hint: { percent: 20, total: 250, unit: 'km' }
  },
  {
    id: '5a_f9_q4', grade: 5, phase: 9, type: 'calibrate', skill: 'problemas',
    tankPercent: 75, total: 200, targetValue: 150, unit: 'litros', shortUnit: 'L', steps: [-50, -10, 10, 50],
    prompt: 'A cisterna da escola guarda <strong>200 litros</strong> de água da chuva. Calibre o tanque para <strong>75% (três quartos)</strong>!',
    correctAnswerText: '150 litros',
    explanation: '1/4 de 200 é 50; logo 3/4 (75%) é 3 × 50 = 150 litros!',
    stepByStep: ['1. Divida 200 por 4 para achar 25%: 200 ÷ 4 = 50.', '2. Multiplique por 3 para achar 75%: 50 × 3 = 150.', '3. Calibre o tanque em 150 litros.'],
    hint: { percent: 75, total: 200, unit: 'litros' }
  },

  /* ===================== FASE 10: Engenharia Suprema EF05MA06 ===================== */
  {
    id: '5a_f10_q1', grade: 5, phase: 10, type: 'calibrate', skill: 'quantidades',
    tankPercent: 25, total: 400, targetValue: 100, unit: 'kWh', shortUnit: 'kWh', steps: [-50, -20, 20, 50],
    prompt: 'A super-bateria central suporta <strong>400 kWh</strong>. Ajuste a carga para exatamente <strong>25% (um quarto)</strong>!',
    correctAnswerText: '100 kWh',
    explanation: '25% de 400 kWh é 100 kWh (400 ÷ 4 = 100).',
    stepByStep: ['1. 25% significa dividir o total por 4.', '2. 400 ÷ 4 = 100.', '3. Ajuste o tanque em 100 kWh.'],
    hint: { percent: 25, total: 400, unit: 'kWh' }
  },
  {
    id: '5a_f10_q2', grade: 5, phase: 10, type: 'shopping', skill: 'descontos',
    tankPercent: 25,
    visual: { kind: 'pricetag', itemName: 'Microscópio Escolar', price: 240, badge: '-25% OFF', badgeType: 'discount' },
    prompt: 'O laboratório vai comprar um microscópio de <strong>R$ 240</strong> com <strong>25% de desconto</strong>. Qual o preço final?',
    options: ['R$ 180', 'R$ 60', 'R$ 200', 'R$ 190'],
    correct: 'R$ 180',
    explanation: '25% de 240 é R$ 60 de desconto. Preço final: 240 − 60 = R$ 180!',
    stepByStep: ['1. Ache 25% de 240: 240 ÷ 4 = R$ 60 de desconto.', '2. Subtraia o desconto: 240 − 60 = R$ 180.', '3. O preço final é R$ 180.'],
    hint: { percent: 25, total: 240, unit: 'reais' }
  },
  {
    id: '5a_f10_q3', grade: 5, phase: 10, type: 'drag_drop', skill: 'fracoes',
    tankPercent: 100,
    prompt: 'Desafio final de equivalência! Conecte cada porcentagem ao seu significado:',
    pairs: [
      { item: '10%', target: '1/10 (décima parte)' },
      { item: '75%', target: '3/4 (três quartos)' },
      { item: '100%', target: '1/1 (o inteiro)' }
    ],
    explanation: '10% = 1/10, 75% = 3/4 e 100% = 1/1 (o inteiro completo)!',
    stepByStep: ['1. 10% = 1/10.', '2. 75% = 3/4.', '3. 100% = 1/1 (o todo).'],
    hint: { percent: 100 }
  },
  {
    id: '5a_f10_q4', grade: 5, phase: 10, type: 'choice', skill: 'problemas',
    tankPercent: 100, visual: { kind: 'tank', percent: 100, label: 'Núcleo 300 kWh' },
    prompt: 'O gerador estava com <strong>200 kWh</strong> e ganhou um <strong>acréscimo de 50%</strong> de potência extra. Qual a potência total agora?',
    options: ['300 kWh', '100 kWh', '250 kWh', '400 kWh'],
    correct: '300 kWh',
    explanation: '50% de 200 é 100 kWh extras. Somando: 200 + 100 = 300 kWh!',
    stepByStep: ['1. Calcule 50% de 200: 200 ÷ 2 = 100 kWh.', '2. Acréscimo significa somar: 200 + 100 = 300 kWh.', '3. A potência total agora é 300 kWh!'],
    hint: { percent: 50, total: 200, unit: 'kWh' }
  }
];
