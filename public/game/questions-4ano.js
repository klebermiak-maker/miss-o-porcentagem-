/**
 * Banco Pedagógico — 4º Ano do Ensino Fundamental
 * 10 Fases x 4 Questões = 40 Questões exclusivas para o 4º Ano
 * Foco: conceitos introdutórios, representação visual, inteiro (100%), metade (50%),
 * quarta parte (25%), décima parte (10%) e situações concretas do cotidiano.
 */

export const PHASES_4ANO = [
  { phase: 1, title: 'Fase 1: O Inteiro e a Metade', theme: '100% e 50% nos tanques' },
  { phase: 2, title: 'Fase 2: A Décima Parte', theme: 'Descobrindo 10% no painel' },
  { phase: 3, title: 'Fase 3: Um Quarto de Energia', theme: 'Visualizando 25% em partes iguais' },
  { phase: 4, title: 'Fase 4: Imagens e Tanques', theme: 'Leitura visual de porcentagens' },
  { phase: 5, title: 'Fase 5: Frações e Porcentagens', theme: 'Ligando 1/2, 1/4, 1/10 e 1/1' },
  { phase: 6, title: 'Fase 6: Gráficos da Escola', theme: 'Lendo gráficos de barras e setores' },
  { phase: 7, title: 'Fase 7: Moedas e Cantina', theme: 'Dinheiro e metade do preço' },
  { phase: 8, title: 'Fase 8: Comparando Cargas', theme: 'Qual tanque tem mais energia?' },
  { phase: 9, title: 'Fase 9: Descontos Simples', theme: 'Ofertas com 10% e 50% de desconto' },
  { phase: 10, title: 'Fase 10: Desafio Final do 4º Ano', theme: 'Revisão completa da Sala Técnica' }
];

export const QUESTIONS_4ANO = [
  /* ===================== FASE 1: O Inteiro e a Metade ===================== */
  {
    id: '4a_f1_q1', grade: 4, phase: 1, type: 'calibrate', skill: 'quantidades',
    tankPercent: 50, total: 100, targetValue: 50, unit: 'litros', shortUnit: 'L', steps: [-10, -5, 5, 10],
    prompt: 'O gerador principal guarda <strong>100 litros</strong> de combustível. Precisamos usar <strong>50% (a metade)</strong> para ligar os computadores. Calibre o tanque!',
    correctAnswerText: '50 litros',
    explanation: '50% representa metade. Metade de 100 litros é 50 litros.',
    stepByStep: ['1. Lembre que 50% significa exatamente a metade.', '2. Divida o total por 2: 100 ÷ 2 = 50.', '3. Portanto, 50% de 100 litros é 50 litros.'],
    hint: { percent: 50, total: 100, unit: 'litros' }
  },
  {
    id: '4a_f1_q2', grade: 4, phase: 1, type: 'visual_match', skill: 'visual',
    tankPercent: 100, visual: { kind: 'tank', percent: 100, label: 'Tanque Completo' },
    prompt: 'Observe o tanque completamente cheio na tela! Qual porcentagem representa <strong>o tanque inteiro</strong>?',
    options: ['100%', '50%', '25%', '10%'],
    correct: '100%',
    explanation: 'O todo completo, sem faltar nada, sempre vale 100%.',
    stepByStep: ['1. O líquido vai do fundo até o topo do tanque.', '2. Quando usamos tudo, temos o inteiro completo.', '3. O inteiro completo é sempre representado por 100%.'],
    hint: { percent: 100 }
  },
  {
    id: '4a_f1_q3', grade: 4, phase: 1, type: 'true_false', skill: 'calculo',
    tankPercent: 50, visual: { kind: 'bar', percent: 50, total: 40, partLabel: '20 L', totalLabel: '40 L' },
    prompt: 'Verdadeiro ou Falso: <strong>50% de 40 litros</strong> de água é igual a <strong>20 litros</strong>.',
    options: ['Verdadeiro', 'Falso'],
    correct: 'Verdadeiro',
    explanation: 'Verdadeiro! 50% é a metade, e a metade de 40 é 20.',
    stepByStep: ['1. 50% significa dividir em 2 partes iguais.', '2. 40 ÷ 2 = 20.', '3. A afirmação está correta: é Verdadeiro!'],
    hint: { percent: 50, total: 40, unit: 'litros' }
  },
  {
    id: '4a_f1_q4', grade: 4, phase: 1, type: 'complete', skill: 'cotidiano',
    tankPercent: 50, visual: { kind: 'grid', totalCells: 10, filledCells: 5, label: '5 de 10 figurinhas' },
    prompt: 'Lucas tinha <strong>20 figurinhas</strong> e deu <strong>50% (metade)</strong> para sua irmã. Ele deu <span class="blank-slot">___</span> figurinhas.',
    options: ['10', '5', '15', '20'],
    correct: '10',
    explanation: 'Metade de 20 figurinhas é 10 figurinhas.',
    stepByStep: ['1. 50% equivale à metade do total.', '2. Divida 20 por 2: 20 ÷ 2 = 10.', '3. O número que completa a frase é 10.'],
    hint: { percent: 50, total: 20, unit: 'figurinhas' }
  },

  /* ===================== FASE 2: A Décima Parte ===================== */
  {
    id: '4a_f2_q1', grade: 4, phase: 2, type: 'calibrate', skill: 'quantidades',
    tankPercent: 10, total: 100, targetValue: 10, unit: 'litros', shortUnit: 'L', steps: [-10, -5, 5, 10],
    prompt: 'O reservatório de testes tem <strong>100 litros</strong>. Para um teste curto, carregue apenas <strong>10% (a décima parte)</strong> no tanque!',
    correctAnswerText: '10 litros',
    explanation: '10% de 100 litros é 10 litros (100 ÷ 10 = 10).',
    stepByStep: ['1. 10% representa a décima parte (dividir por 10).', '2. Divida 100 por 10: 100 ÷ 10 = 10.', '3. Calibre o tanque para 10 litros.'],
    hint: { percent: 10, total: 100, unit: 'litros' }
  },
  {
    id: '4a_f2_q2', grade: 4, phase: 2, type: 'choice', skill: 'calculo',
    tankPercent: 10, visual: { kind: 'bar', percent: 10, total: 60, partLabel: '?', totalLabel: '60 kWh' },
    prompt: 'O painel solar da escola gerou <strong>60 kWh</strong>. Quanto vale <strong>10% (a décima parte)</strong> dessa energia?',
    options: ['6 kWh', '10 kWh', '30 kWh', '12 kWh'],
    correct: '6 kWh',
    explanation: 'Para achar 10% de 60, dividimos 60 por 10, que dá 6 kWh.',
    stepByStep: ['1. 10% significa dividir o total por 10.', '2. Corte o último zero de 60: 60 ÷ 10 = 6.', '3. Resposta correta: 6 kWh.'],
    hint: { percent: 10, total: 60, unit: 'kWh' }
  },
  {
    id: '4a_f2_q3', grade: 4, phase: 2, type: 'visual_match', skill: 'visual',
    tankPercent: 10, visual: { kind: 'grid', totalCells: 10, filledCells: 1, label: '1 parte pintada de 10' },
    prompt: 'A barra foi dividida em <strong>10 partes iguais</strong> e apenas <strong>1 parte</strong> está acesa. Qual porcentagem está representada?',
    options: ['10%', '25%', '50%', '100%'],
    correct: '10%',
    explanation: '1 parte de 10 partes iguais corresponde exatamente a 10%.',
    stepByStep: ['1. Conte o total de quadradinhos: são 10.', '2. Conte quantos estão coloridos: apenas 1.', '3. 1 de 10 é a décima parte, ou seja, 10%.'],
    hint: { percent: 10 }
  },
  {
    id: '4a_f2_q4', grade: 4, phase: 2, type: 'true_false', skill: 'cotidiano',
    tankPercent: 10, visual: { kind: 'tank', percent: 10, label: '10% de 200 L' },
    prompt: 'Verdadeiro ou Falso: Em uma caixa de <strong>200 litros</strong> de água, <strong>10%</strong> equivale a <strong>50 litros</strong>.',
    options: ['Verdadeiro', 'Falso'],
    correct: 'Falso',
    explanation: 'Falso! 10% de 200 é 200 ÷ 10 = 20 litros (e não 50 litros).',
    stepByStep: ['1. Para achar 10%, dividimos o número por 10.', '2. 200 ÷ 10 = 20 litros.', '3. Como 20 é diferente de 50, a frase é Falsa.'],
    hint: { percent: 10, total: 200, unit: 'litros' }
  },

  /* ===================== FASE 3: Um Quarto de Energia ===================== */
  {
    id: '4a_f3_q1', grade: 4, phase: 3, type: 'visual_match', skill: 'visual',
    tankPercent: 25, visual: { kind: 'pie', parts: 4, filled: 1, color: '#f97316', label: '1 de 4 fatias' },
    prompt: 'O círculo de energia foi dividido em <strong>4 partes iguais</strong> e <strong>1 parte</strong> está colorida. Que porcentagem é essa?',
    options: ['25%', '10%', '50%', '75%'],
    correct: '25%',
    explanation: '1 de 4 partes iguais (um quarto) representa 25%.',
    stepByStep: ['1. O círculo inteiro (100%) foi repartido em 4 fatias iguais.', '2. 100% ÷ 4 = 25% para cada fatia.', '3. Com 1 fatia pintada, temos 25%.'],
    hint: { percent: 25 }
  },
  {
    id: '4a_f3_q2', grade: 4, phase: 3, type: 'calibrate', skill: 'quantidades',
    tankPercent: 25, total: 40, targetValue: 10, unit: 'litros', shortUnit: 'L', steps: [-10, -5, 5, 10],
    prompt: 'O tanque compacto comporta <strong>40 litros</strong>. Encha exatamente <strong>25% (a quarta parte)</strong> dele!',
    correctAnswerText: '10 litros',
    explanation: '25% de 40 litros é 10 litros, pois 40 ÷ 4 = 10.',
    stepByStep: ['1. 25% significa dividir o total em 4 partes iguais.', '2. Divida 40 por 4: 40 ÷ 4 = 10.', '3. Encha o tanque até marcar 10 litros.'],
    hint: { percent: 25, total: 40, unit: 'litros' }
  },
  {
    id: '4a_f3_q3', grade: 4, phase: 3, type: 'choice', skill: 'calculo',
    tankPercent: 25, visual: { kind: 'bar', percent: 25, total: 100, partLabel: '?', totalLabel: '100 lápis' },
    prompt: 'A sala de artes tem <strong>100 lápis de cor</strong> e <strong>25% (um quarto)</strong> são azuis. Quantos lápis são azuis?',
    options: ['25 lápis', '50 lápis', '10 lápis', '40 lápis'],
    correct: '25 lápis',
    explanation: '25% de 100 significa exatamente 25 em cada 100, ou seja, 25 lápis.',
    stepByStep: ['1. 25% quer dizer "25 por cento", ou 25 a cada 100.', '2. Também podemos dividir 100 ÷ 4 = 25.', '3. Há 25 lápis azuis.'],
    hint: { percent: 25, total: 100, unit: 'lápis' }
  },
  {
    id: '4a_f3_q4', grade: 4, phase: 3, type: 'complete', skill: 'problemas',
    tankPercent: 25, visual: { kind: 'pie', parts: 4, filled: 1, color: '#0284c7', label: '1/4 de 20 livros' },
    prompt: 'Numa estante com <strong>20 livros</strong>, <strong>25% (um quarto)</strong> são gibis. Então existem <span class="blank-slot">___</span> gibis na estante.',
    options: ['5', '4', '10', '8'],
    correct: '5',
    explanation: 'Um quarto (25%) de 20 livros é 20 ÷ 4 = 5 gibis.',
    stepByStep: ['1. 25% corresponde à quarta parte (dividir por 4).', '2. Faça 20 ÷ 4 = 5.', '3. Existem 5 gibis na estante.'],
    hint: { percent: 25, total: 20, unit: 'livros' }
  },

  /* ===================== FASE 4: Imagens e Tanques ===================== */
  {
    id: '4a_f4_q1', grade: 4, phase: 4, type: 'visual_match', skill: 'visual',
    tankPercent: 50, visual: { kind: 'tank', percent: 50, label: 'Nível do Tanque' },
    prompt: 'Olhe a altura do líquido brilhante no tanque! Qual porcentagem está preenchida?',
    options: ['50%', '10%', '25%', '100%'],
    correct: '50%',
    explanation: 'O líquido alcança exatamente a marca do meio: 50%.',
    stepByStep: ['1. Observe a linha central do tanque.', '2. O líquido está preenchido exatamente até a metade.', '3. Metade corresponde a 50%.'],
    hint: { percent: 50 }
  },
  {
    id: '4a_f4_q2', grade: 4, phase: 4, type: 'visual_match', skill: 'visual',
    tankPercent: 75, visual: { kind: 'tank', percent: 75, label: 'Nível do Tanque' },
    prompt: 'O tanque tem 4 faixas iguais e <strong>3 faixas</strong> estão cheias! Qual porcentagem aparece no tanque?',
    options: ['75%', '25%', '50%', '10%'],
    correct: '75%',
    explanation: '3 faixas de 4 (25% + 25% + 25%) formam 75%!',
    stepByStep: ['1. Cada uma das 4 partes do tanque vale 25%.', '2. Com 3 partes cheias, somamos: 25% + 25% + 25%.', '3. 25 + 25 + 25 = 75%.'],
    hint: { percent: 75 }
  },
  {
    id: '4a_f4_q3', grade: 4, phase: 4, type: 'drag_drop', skill: 'visual',
    tankPercent: 50,
    prompt: 'Arraste (ou toque) cada porcentagem para a descrição correta do tanque:',
    pairs: [
      { item: '100%', target: 'Tanque cheio (inteiro)' },
      { item: '50%', target: 'Tanque pela metade' },
      { item: '10%', target: 'Décima parte do tanque' }
    ],
    explanation: '100% é o inteiro, 50% é a metade e 10% é a décima parte!',
    stepByStep: ['1. Inteiro completo = 100%.', '2. Metade exata = 50%.', '3. 1 parte de 10 (décima parte) = 10%.'],
    hint: { percent: 50 }
  },
  {
    id: '4a_f4_q4', grade: 4, phase: 4, type: 'calibrate', skill: 'quantidades',
    tankPercent: 50, total: 60, targetValue: 30, unit: 'kWh', shortUnit: 'kWh', steps: [-10, -5, 5, 10],
    prompt: 'A bateria do laboratório tem capacidade de <strong>60 kWh</strong>. Carregue <strong>50% (a metade)</strong> dessa energia!',
    correctAnswerText: '30 kWh',
    explanation: '50% de 60 kWh é 30 kWh, pois 60 ÷ 2 = 30.',
    stepByStep: ['1. 50% significa metade.', '2. Divida 60 por 2: 60 ÷ 2 = 30.', '3. Calibre o tanque em 30 kWh.'],
    hint: { percent: 50, total: 60, unit: 'kWh' }
  },

  /* ===================== FASE 5: Frações e Porcentagens ===================== */
  {
    id: '4a_f5_q1', grade: 4, phase: 5, type: 'drag_drop', skill: 'fracoes',
    tankPercent: 50,
    prompt: 'Associe cada <strong>fração</strong> à sua <strong>porcentagem</strong> equivalente:',
    pairs: [
      { item: '1/2', target: '50%' },
      { item: '1/4', target: '25%' },
      { item: '1/10', target: '10%' }
    ],
    explanation: '1/2 equivale a 50%, 1/4 equivale a 25% e 1/10 equivale a 10%!',
    stepByStep: ['1. 1/2 (metade) = 100% ÷ 2 = 50%.', '2. 1/4 (um quarto) = 100% ÷ 4 = 25%.', '3. 1/10 (um décimo) = 100% ÷ 10 = 10%.'],
    hint: { percent: 25 }
  },
  {
    id: '4a_f5_q2', grade: 4, phase: 5, type: 'choice', skill: 'fracoes',
    tankPercent: 50, visual: { kind: 'pie', parts: 2, filled: 1, color: '#eab308', label: 'Fração 1/2' },
    prompt: 'A fração <strong>1/2</strong> representa exatamente qual porcentagem?',
    options: ['50%', '20%', '10%', '25%'],
    correct: '50%',
    explanation: 'A fração 1/2 significa metade, que é sempre 50%.',
    stepByStep: ['1. O denominador 2 mostra que dividimos o todo em 2 partes iguais.', '2. 100% dividido por 2 partes dá 50% cada.', '3. Logo, 1/2 = 50%.'],
    hint: { percent: 50 }
  },
  {
    id: '4a_f5_q3', grade: 4, phase: 5, type: 'true_false', skill: 'fracoes',
    tankPercent: 25, visual: { kind: 'pie', parts: 4, filled: 1, color: '#f97316', label: 'Fração 1/4' },
    prompt: 'Verdadeiro ou Falso: A fração <strong>1/4 (um quarto)</strong> representa <strong>25%</strong> de um inteiro.',
    options: ['Verdadeiro', 'Falso'],
    correct: 'Verdadeiro',
    explanation: 'Verdadeiro! 1/4 é uma de quatro partes iguais, ou seja, 25%.',
    stepByStep: ['1. Divida 100% em 4 partes iguais: 100 ÷ 4 = 25.', '2. Uma parte de quatro (1/4) vale 25%.', '3. Portanto, a afirmação é Verdadeira!'],
    hint: { percent: 25 }
  },
  {
    id: '4a_f5_q4', grade: 4, phase: 5, type: 'complete', skill: 'fracoes',
    tankPercent: 10, visual: { kind: 'grid', totalCells: 10, filledCells: 1, label: '1/10 do painel' },
    prompt: 'Quando um painel tem <strong>1/10</strong> das luzes acesas, dizemos que <span class="blank-slot">___</span> das luzes estão acesas.',
    options: ['10%', '50%', '25%', '1%'],
    correct: '10%',
    explanation: 'A fração 1/10 (um décimo) equivale a 10%.',
    stepByStep: ['1. Dividimos 100% em 10 partes iguais.', '2. 100% ÷ 10 = 10%.', '3. Portanto, 1/10 = 10%.'],
    hint: { percent: 10 }
  },

  /* ===================== FASE 6: Gráficos da Escola ===================== */
  {
    id: '4a_f6_q1', grade: 4, phase: 6, type: 'chart', skill: 'graficos',
    tankPercent: 50,
    visual: {
      kind: 'barchart',
      title: 'Fruta Favorita da Turma (40 alunos)',
      bars: [
        { label: 'Maçã', value: 50, color: '#ef4444' },
        { label: 'Banana', value: 25, color: '#eab308' },
        { label: 'Uva', value: 25, color: '#8b5cf6' }
      ]
    },
    prompt: 'Observe o gráfico de <strong>40 alunos</strong>! <strong>50%</strong> escolheram Maçã. Quantos alunos escolheram Maçã?',
    options: ['20 alunos', '10 alunos', '30 alunos', '5 alunos'],
    correct: '20 alunos',
    explanation: '50% é a metade de 40 alunos: 40 ÷ 2 = 20 alunos.',
    stepByStep: ['1. Veja no gráfico que Maçã tem 50%.', '2. 50% significa metade do total de 40 alunos.', '3. 40 ÷ 2 = 20 alunos.'],
    hint: { percent: 50, total: 40, unit: 'alunos' }
  },
  {
    id: '4a_f6_q2', grade: 4, phase: 6, type: 'chart', skill: 'graficos',
    tankPercent: 25,
    visual: {
      kind: 'piechart',
      title: 'Esportes no Recreio (100%)',
      slices: [
        { label: 'Futebol 50%', percent: 50, color: '#10b981' },
        { label: 'Queimada 25%', percent: 25, color: '#3b82f6' },
        { label: 'Vôlei 25%', percent: 25, color: '#f59e0b' }
      ]
    },
    prompt: 'No gráfico circular, qual esporte representa exatamente <strong>a metade</strong> das crianças?',
    options: ['Futebol', 'Queimada', 'Vôlei'],
    correct: 'Futebol',
    explanation: 'Futebol ocupa 50% do gráfico circular, que é exatamente a metade!',
    stepByStep: ['1. Metade equivale a 50%.', '2. No gráfico, a fatia de 50% pertence ao Futebol.', '3. Resposta: Futebol.'],
    hint: { percent: 50 }
  },
  {
    id: '4a_f6_q3', grade: 4, phase: 6, type: 'chart', skill: 'graficos',
    tankPercent: 10,
    visual: {
      kind: 'barchart',
      title: 'Consumo de Energia por Sala (100 kWh)',
      bars: [
        { label: 'Informática', value: 50, color: '#0284c7' },
        { label: 'Quadra', value: 40, color: '#10b981' },
        { label: 'Biblioteca', value: 10, color: '#f59e0b' }
      ]
    },
    prompt: 'O total de energia das salas é <strong>100 kWh</strong>. Segundo o gráfico, quantos kWh a <strong>Biblioteca (10%)</strong> consumiu?',
    options: ['10 kWh', '40 kWh', '50 kWh', '20 kWh'],
    correct: '10 kWh',
    explanation: '10% de 100 kWh é exatamente 10 kWh!',
    stepByStep: ['1. Localize a barra da Biblioteca: ela marca 10%.', '2. Calcule 10% de 100: 100 ÷ 10 = 10.', '3. A Biblioteca consumiu 10 kWh.'],
    hint: { percent: 10, total: 100, unit: 'kWh' }
  },
  {
    id: '4a_f6_q4', grade: 4, phase: 6, type: 'chart', skill: 'graficos',
    tankPercent: 25,
    visual: {
      kind: 'barchart',
      title: 'Clube de Leitura (20 alunos)',
      bars: [
        { label: 'Aventura', value: 50, color: '#2563eb' },
        { label: 'Fábulas', value: 25, color: '#10b981' },
        { label: 'Ciências', value: 25, color: '#f97316' }
      ]
    },
    prompt: 'De <strong>20 alunos</strong> no Clube de Leitura, <strong>25%</strong> preferem Ciências. Quantos alunos são?',
    options: ['5 alunos', '10 alunos', '4 alunos', '8 alunos'],
    correct: '5 alunos',
    explanation: '25% de 20 alunos é a quarta parte: 20 ÷ 4 = 5 alunos.',
    stepByStep: ['1. 25% representa 1 quarto (dividir por 4).', '2. Divida 20 alunos por 4: 20 ÷ 4 = 5.', '3. São 5 alunos.'],
    hint: { percent: 25, total: 20, unit: 'alunos' }
  },

  /* ===================== FASE 7: Moedas e Cantina ===================== */
  {
    id: '4a_f7_q1', grade: 4, phase: 7, type: 'shopping', skill: 'dinheiro',
    tankPercent: 50,
    visual: { kind: 'money', amount: 20, percent: 50, mode: 'part', itemName: 'Cofrinho de Moedas', coins: [10, 10] },
    prompt: 'Sofia juntou <strong>R$ 20</strong> no cofrinho e gastou <strong>50% (a metade)</strong> na cantina. Quanto ela gastou?',
    options: ['R$ 10', 'R$ 5', 'R$ 15', 'R$ 2'],
    correct: 'R$ 10',
    explanation: 'Metade (50%) de R$ 20 é R$ 10.',
    stepByStep: ['1. 50% significa exatamente a metade.', '2. Divida R$ 20 por 2: 20 ÷ 2 = 10.', '3. Sofia gastou R$ 10.'],
    hint: { percent: 50, total: 20, unit: 'reais' }
  },
  {
    id: '4a_f7_q2', grade: 4, phase: 7, type: 'shopping', skill: 'dinheiro',
    tankPercent: 10,
    visual: { kind: 'money', amount: 100, percent: 10, mode: 'part', itemName: 'Mesada do Mês', coins: [50, 50] },
    prompt: 'Pedro recebeu <strong>R$ 100</strong> e decidiu guardar <strong>10% (a décima parte)</strong>. Quantos reais ele guardou?',
    options: ['R$ 10', 'R$ 20', 'R$ 50', 'R$ 5'],
    correct: 'R$ 10',
    explanation: '10% de R$ 100 é R$ 10 (100 ÷ 10 = 10).',
    stepByStep: ['1. Para calcular 10%, dividimos por 10.', '2. 100 ÷ 10 = 10.', '3. Pedro guardou R$ 10.'],
    hint: { percent: 10, total: 100, unit: 'reais' }
  },
  {
    id: '4a_f7_q3', grade: 4, phase: 7, type: 'shopping', skill: 'dinheiro',
    tankPercent: 25,
    visual: { kind: 'money', amount: 40, percent: 25, mode: 'part', itemName: 'Economias da Feira', coins: [20, 20] },
    prompt: 'Ana tinha <strong>R$ 40</strong> e usou <strong>25% (um quarto)</strong> para comprar um caderno. Quanto custou o caderno?',
    options: ['R$ 10', 'R$ 20', 'R$ 8', 'R$ 15'],
    correct: 'R$ 10',
    explanation: 'Um quarto (25%) de R$ 40 é R$ 10, pois 40 ÷ 4 = 10.',
    stepByStep: ['1. 25% é a quarta parte (dividir por 4).', '2. Calcule 40 ÷ 4 = 10.', '3. O caderno custou R$ 10.'],
    hint: { percent: 25, total: 40, unit: 'reais' }
  },
  {
    id: '4a_f7_q4', grade: 4, phase: 7, type: 'complete', skill: 'dinheiro',
    tankPercent: 100,
    visual: { kind: 'money', amount: 50, percent: 100, mode: 'part', itemName: 'Nota de R$ 50', coins: [50] },
    prompt: 'Se você tem uma nota de <strong>R$ 50</strong> e gasta <strong>100%</strong> dela, você gastou <span class="blank-slot">___</span>.',
    options: ['R$ 50', 'R$ 25', 'R$ 10', 'R$ 5'],
    correct: 'R$ 50',
    explanation: '100% representa o valor inteiro: todos os R$ 50!',
    stepByStep: ['1. 100% é o todo completo.', '2. O todo de R$ 50 é o próprio R$ 50.', '3. Você gastou R$ 50.'],
    hint: { percent: 100, total: 50, unit: 'reais' }
  },

  /* ===================== FASE 8: Comparando Cargas ===================== */
  {
    id: '4a_f8_q1', grade: 4, phase: 8, type: 'compare', skill: 'comparacao',
    tankPercent: 50,
    visual: { kind: 'compare', left: { label: 'Tanque Alfa', pct: 50, sub: 'Metade' }, right: { label: 'Tanque Beta', pct: 25, sub: 'Um quarto' } },
    prompt: 'Dois tanques têm o mesmo tamanho. O <strong>Tanque Alfa está em 50%</strong> e o <strong>Tanque Beta está em 25%</strong>. Qual tem MAIS energia?',
    options: ['Tanque Alfa (50%)', 'Tanque Beta (25%)', 'Têm a mesma energia'],
    correct: 'Tanque Alfa (50%)',
    explanation: '50% (metade) é maior que 25% (um quarto)!',
    stepByStep: ['1. Compare as porcentagens: 50% é maior que 25%.', '2. Na verdade, 50% é o dobro de 25%.', '3. Portanto, o Tanque Alfa tem mais energia.'],
    hint: { percent: 50 }
  },
  {
    id: '4a_f8_q2', grade: 4, phase: 8, type: 'compare', skill: 'comparacao',
    tankPercent: 50,
    visual: { kind: 'compare', left: { label: '50% de 20 L', pct: 50, sub: 'Caixa A' }, right: { label: '10% de 100 L', pct: 10, sub: 'Caixa B' } },
    prompt: 'Compare as quantidades: <strong>50% de 20 litros</strong> e <strong>10% de 100 litros</strong>. O que descobrimos?',
    options: ['São iguais (10 litros cada)', '50% de 20 L é maior', '10% de 100 L é maior'],
    correct: 'São iguais (10 litros cada)',
    explanation: '50% de 20 é 10 litros, e 10% de 100 também é 10 litros!',
    stepByStep: ['1. Calcule o primeiro: metade de 20 é 20 ÷ 2 = 10 litros.', '2. Calcule o segundo: décima parte de 100 é 100 ÷ 10 = 10 litros.', '3. Os dois valores são exatamente iguais: 10 litros!'],
    hint: { percent: 50, total: 20, unit: 'litros' }
  },
  {
    id: '4a_f8_q3', grade: 4, phase: 8, type: 'true_false', skill: 'comparacao',
    tankPercent: 75,
    visual: { kind: 'compare', left: { label: '75%', pct: 75, sub: '3/4' }, right: { label: '50%', pct: 50, sub: '1/2' } },
    prompt: 'Verdadeiro ou Falso: Um tanque com <strong>75%</strong> de carga está mais cheio do que um tanque igual com <strong>50%</strong>.',
    options: ['Verdadeiro', 'Falso'],
    correct: 'Verdadeiro',
    explanation: 'Verdadeiro! 75% (três quartos) é maior do que 50% (metade).',
    stepByStep: ['1. Compare os números: 75 é maior que 50.', '2. 75% tem 3 quartos, enquanto 50% tem 2 quartos.', '3. A frase é Verdadeira!'],
    hint: { percent: 75 }
  },
  {
    id: '4a_f8_q4', grade: 4, phase: 8, type: 'compare', skill: 'comparacao',
    tankPercent: 50,
    visual: { kind: 'compare', left: { label: '50% de 80', pct: 50, sub: 'Grupo A' }, right: { label: '10% de 200', pct: 10, sub: 'Grupo B' } },
    prompt: 'Qual quantidade é <strong>MAIOR</strong>: <strong>50% de 80</strong> ou <strong>10% de 200</strong>?',
    options: ['50% de 80 (vale 40)', '10% de 200 (vale 20)', 'São iguais'],
    correct: '50% de 80 (vale 40)',
    explanation: '50% de 80 é 40, e 10% de 200 é 20. Como 40 > 20, 50% de 80 é maior!',
    stepByStep: ['1. 50% de 80 = 80 ÷ 2 = 40.', '2. 10% de 200 = 200 ÷ 10 = 20.', '3. 40 é maior que 20!'],
    hint: { percent: 50, total: 80, unit: 'unidades' }
  },

  /* ===================== FASE 9: Descontos Simples ===================== */
  {
    id: '4a_f9_q1', grade: 4, phase: 9, type: 'shopping', skill: 'descontos',
    tankPercent: 50,
    visual: { kind: 'pricetag', itemName: 'Bola de Futebol', price: 40, badge: '-50% OFF', badgeType: 'discount' },
    prompt: 'Uma bola custa <strong>R$ 40</strong> e está com <strong>50% de desconto</strong> (metade do preço). Quanto você vai pagar?',
    options: ['R$ 20', 'R$ 30', 'R$ 10', 'R$ 35'],
    correct: 'R$ 20',
    explanation: 'Desconto de 50% tira metade de R$ 40 (R$ 20). Você paga R$ 20!',
    stepByStep: ['1. Ache o desconto: 50% de R$ 40 = 40 ÷ 2 = R$ 20.', '2. Tire o desconto do preço: 40 − 20 = R$ 20.', '3. O preço final da bola é R$ 20.'],
    hint: { percent: 50, total: 40, unit: 'reais' }
  },
  {
    id: '4a_f9_q2', grade: 4, phase: 9, type: 'shopping', skill: 'descontos',
    tankPercent: 10,
    visual: { kind: 'pricetag', itemName: 'Mochila Escolar', price: 100, badge: '-10% OFF', badgeType: 'discount' },
    prompt: 'A mochila custa <strong>R$ 100</strong> e tem <strong>10% de desconto</strong>. Qual é o valor do <strong>desconto</strong> em reais?',
    options: ['R$ 10', 'R$ 90', 'R$ 50', 'R$ 20'],
    correct: 'R$ 10',
    explanation: '10% de R$ 100 é R$ 10 de desconto!',
    stepByStep: ['1. A pergunta pede o valor do desconto (10% de R$ 100).', '2. Divida 100 por 10: 100 ÷ 10 = 10.', '3. O desconto é de R$ 10.'],
    hint: { percent: 10, total: 100, unit: 'reais' }
  },
  {
    id: '4a_f9_q3', grade: 4, phase: 9, type: 'shopping', skill: 'descontos',
    tankPercent: 10,
    visual: { kind: 'pricetag', itemName: 'Jogo de Tabuleiro', price: 50, badge: '-10% OFF', badgeType: 'discount' },
    prompt: 'Um jogo custa <strong>R$ 50</strong> e ganhou <strong>10% de desconto</strong> (R$ 5 a menos). Qual será o preço final?',
    options: ['R$ 45', 'R$ 40', 'R$ 55', 'R$ 25'],
    correct: 'R$ 45',
    explanation: '10% de R$ 50 é R$ 5. Subtraindo: 50 − 5 = R$ 45!',
    stepByStep: ['1. 10% de 50 = 50 ÷ 10 = R$ 5 de desconto.', '2. Desconto significa diminuir do preço: 50 − 5 = 45.', '3. Você vai pagar R$ 45.'],
    hint: { percent: 10, total: 50, unit: 'reais' }
  },
  {
    id: '4a_f9_q4', grade: 4, phase: 9, type: 'shopping', skill: 'acrescimos',
    tankPercent: 10,
    visual: { kind: 'pricetag', itemName: 'Lanche Especial', price: 20, badge: '+10% EXTRA', badgeType: 'markup' },
    prompt: 'Um lanche custava <strong>R$ 20</strong> e teve um <strong>acréscimo (aumento) de 10%</strong>. Qual é o novo preço?',
    options: ['R$ 22', 'R$ 18', 'R$ 30', 'R$ 25'],
    correct: 'R$ 22',
    explanation: '10% de R$ 20 é R$ 2. Com o acréscimo: 20 + 2 = R$ 22!',
    stepByStep: ['1. Calcule 10% de R$ 20: 20 ÷ 10 = R$ 2.', '2. Acréscimo significa somar ao valor: 20 + 2 = 22.', '3. O novo preço é R$ 22.'],
    hint: { percent: 10, total: 20, unit: 'reais' }
  },

  /* ===================== FASE 10: Desafio Final do 4º Ano ===================== */
  {
    id: '4a_f10_q1', grade: 4, phase: 10, type: 'calibrate', skill: 'quantidades',
    tankPercent: 50, total: 200, targetValue: 100, unit: 'litros', shortUnit: 'L', steps: [-50, -10, 10, 50],
    prompt: 'O grande reservatório solar comporta <strong>200 litros</strong>. Calibre o tanque para <strong>50% (a metade)</strong> da capacidade!',
    correctAnswerText: '100 litros',
    explanation: '50% de 200 litros é 100 litros (200 ÷ 2 = 100).',
    stepByStep: ['1. 50% é sempre a metade.', '2. Divida 200 por 2: 200 ÷ 2 = 100.', '3. Ajuste o tanque até marcar 100 litros.'],
    hint: { percent: 50, total: 200, unit: 'litros' }
  },
  {
    id: '4a_f10_q2', grade: 4, phase: 10, type: 'drag_drop', skill: 'calculo',
    tankPercent: 50,
    prompt: 'Conecte cada cálculo ao resultado correto para estabilizar a sala técnica:',
    pairs: [
      { item: '50% de 80', target: '40' },
      { item: '10% de 80', target: '8' },
      { item: '25% de 80', target: '20' }
    ],
    explanation: 'Metade de 80 é 40, um décimo de 80 é 8, e um quarto de 80 é 20!',
    stepByStep: ['1. 50% de 80 = 80 ÷ 2 = 40.', '2. 10% de 80 = 80 ÷ 10 = 8.', '3. 25% de 80 = 80 ÷ 4 = 20.'],
    hint: { percent: 25, total: 80, unit: 'unidades' }
  },
  {
    id: '4a_f10_q3', grade: 4, phase: 10, type: 'choice', skill: 'problemas',
    tankPercent: 50, visual: { kind: 'tank', percent: 50, label: 'Bateria 120 kWh' },
    prompt: 'Um ônibus elétrico tem bateria de <strong>120 kWh</strong> e já usou <strong>50%</strong> na viagem. Quantos kWh ainda restam?',
    options: ['60 kWh', '30 kWh', '12 kWh', '100 kWh'],
    correct: '60 kWh',
    explanation: 'Se usou metade (50%), ainda resta a outra metade: 120 ÷ 2 = 60 kWh!',
    stepByStep: ['1. O total é 120 kWh.', '2. Metade de 120 é 120 ÷ 2 = 60 kWh.', '3. Ainda restam 60 kWh na bateria.'],
    hint: { percent: 50, total: 120, unit: 'kWh' }
  },
  {
    id: '4a_f10_q4', grade: 4, phase: 10, type: 'calibrate', skill: 'quantidades',
    tankPercent: 100, total: 80, targetValue: 80, unit: 'kWh', shortUnit: 'kWh', steps: [-20, -10, 10, 20],
    prompt: 'Missão final do 4º Ano! O núcleo de energia comporta <strong>80 kWh</strong>. Carregue <strong>100% (o tanque inteiro)</strong> para vencer!',
    correctAnswerText: '80 kWh',
    explanation: '100% representa o tanque completo: todos os 80 kWh!',
    stepByStep: ['1. 100% significa o valor inteiro.', '2. A capacidade máxima é 80 kWh.', '3. Encha o tanque até chegar em 80 kWh!'],
    hint: { percent: 100, total: 80, unit: 'kWh' }
  }
];
