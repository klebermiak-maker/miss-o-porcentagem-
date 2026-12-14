/**
 * Visuals — Simulações Visuais Interativas em SVG (Tanques, Gráficos Circulares,
 * Barras de Progresso, Moedas/Cédulas R$, Etiquetas de Preço, Grades e Comparações)
 */

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function colorForPercent(pct) {
  if (pct <= 15) return '#ef4444';
  if (pct <= 35) return '#f97316';
  if (pct <= 60) return '#eab308';
  if (pct <= 85) return '#10b981';
  return '#06b6d4';
}

export function renderTankSvg(percent, label = '', hidePercentText = false) {
  const pct = Math.max(0, Math.min(100, Math.round(percent)));
  const maxH = 88;
  const fillH = Math.max(3, Math.round((pct / 100) * maxH));
  const fillY = 18 + (maxH - fillH);
  const col = colorForPercent(pct);
  const caption = hidePercentText ? '?' : `${pct}%`;

  return `<div class="vis-card vis-tank-card" role="img" aria-label="${escHtml(label || 'Tanque de energia')}: ${hidePercentText ? 'nível para identificar' : pct + ' por cento'}">
    <svg width="88" height="128" viewBox="0 0 88 128" aria-hidden="true">
      <rect x="20" y="6" width="48" height="10" rx="4" fill="#334155"/>
      <rect x="14" y="16" width="60" height="92" rx="11" fill="#e2e8f0" stroke="#0f172a" stroke-width="2.5"/>
      <rect x="17" y="${fillY}" width="54" height="${fillH}" rx="8" fill="${col}"/>
      <line x1="14" y1="39" x2="28" y2="39" stroke="#334155" stroke-width="1.8"/>
      <line x1="14" y1="62" x2="36" y2="62" stroke="#0f172a" stroke-width="2.4"/>
      <line x1="14" y1="84" x2="28" y2="84" stroke="#334155" stroke-width="1.8"/>
      <line x1="14" y1="97" x2="23" y2="97" stroke="#64748b" stroke-width="1.5"/>
      <rect x="10" y="108" width="68" height="16" rx="5" fill="#0f172a"/>
      <text x="44" y="120" text-anchor="middle" fill="#ffffff" font-family="JetBrains Mono, monospace" font-weight="700" font-size="11">${caption}</text>
    </svg>
    ${label ? `<div class="vis-caption">${escHtml(label)}</div>` : ''}
  </div>`;
}

export function renderPiePartsSvg(parts, filled, color, label = '') {
  const cx = 56, cy = 56, r = 46;
  let paths = '';
  if (parts <= 1) {
    paths = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" stroke="#0f172a" stroke-width="2.5"/>`;
  } else {
    for (let i = 0; i < parts; i++) {
      const a1 = -Math.PI / 2 + (i * 2 * Math.PI) / parts;
      const a2 = -Math.PI / 2 + ((i + 1) * 2 * Math.PI) / parts;
      const x1 = cx + r * Math.cos(a1);
      const y1 = cy + r * Math.sin(a1);
      const x2 = cx + r * Math.cos(a2);
      const y2 = cy + r * Math.sin(a2);
      const largeArc = a2 - a1 > Math.PI ? 1 : 0;
      const fill = i < filled ? color : '#ffffff';
      paths += `<path d="M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z" fill="${fill}" stroke="#334155" stroke-width="2"/>`;
    }
    paths += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#0f172a" stroke-width="2.5"/>`;
  }

  return `<div class="vis-card" role="img" aria-label="Gráfico circular dividido em ${parts} partes com ${filled} preenchidas. ${escHtml(label)}">
    <svg width="112" height="112" viewBox="0 0 112 112" aria-hidden="true">${paths}</svg>
    ${label ? `<div class="vis-caption">${escHtml(label)}</div>` : ''}
  </div>`;
}

export function renderPieChartSvg(title, slices) {
  const cx = 58, cy = 58, r = 48;
  let currentAngle = -Math.PI / 2;
  let paths = '';
  slices.forEach(s => {
    const sweep = (s.percent / 100) * 2 * Math.PI;
    const endAngle = currentAngle + sweep;
    const x1 = cx + r * Math.cos(currentAngle);
    const y1 = cy + r * Math.sin(currentAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const largeArc = sweep > Math.PI ? 1 : 0;
    paths += `<path d="M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z" fill="${s.color}" stroke="#ffffff" stroke-width="2"/>`;
    currentAngle = endAngle;
  });
  paths += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#0f172a" stroke-width="2"/>`;

  const legendHtml = slices.map(s =>
    `<div class="vis-legend-item"><span class="vis-swatch" style="background:${s.color}"></span><span>${escHtml(s.label)}</span></div>`
  ).join('');

  return `<div class="vis-card vis-chart-card" role="img" aria-label="Gráfico circular: ${escHtml(title)}. ${slices.map(s => s.label).join(', ')}">
    <div class="vis-chart-title">${escHtml(title)}</div>
    <div class="vis-chart-row">
      <svg width="116" height="116" viewBox="0 0 116 116" aria-hidden="true">${paths}</svg>
      <div class="vis-legend">${legendHtml}</div>
    </div>
  </div>`;
}

export function renderBarChartSvg(title, bars) {
  const rows = bars.map(b => `
    <div class="vis-barchart-row">
      <span class="vis-bar-lbl">${escHtml(b.label)}</span>
      <div class="vis-bar-track">
        <div class="vis-bar-fill" style="width:${Math.max(4, b.value)}%;background:${b.color}"></div>
      </div>
      <span class="vis-bar-val">${b.value}%</span>
    </div>
  `).join('');

  return `<div class="vis-card vis-barchart-card" role="img" aria-label="Gráfico de barras: ${escHtml(title)}. ${bars.map(b => `${b.label}: ${b.value}%`).join(', ')}">
    <div class="vis-chart-title">${escHtml(title)}</div>
    <div class="vis-barchart-list">${rows}</div>
  </div>`;
}

export function renderPriceTagVisual(visual) {
  const isDiscount = visual.badgeType === 'discount';
  return `<div class="vis-card vis-pricetag-card ${isDiscount ? 'discount' : 'markup'}" role="img" aria-label="Etiqueta de preço: ${escHtml(visual.itemName)}, valor original R$ ${visual.price}, ${escHtml(visual.badge)}">
    <div class="vis-tag-ribbon">${escHtml(visual.badge)}</div>
    <div class="vis-tag-name">${escHtml(visual.itemName)}</div>
    <div class="vis-tag-price">R$ ${visual.price},00</div>
  </div>`;
}

export function renderMoneyVisual(visual) {
  const coinsHtml = (visual.coins || [visual.amount]).map(val => {
    const isBill = val >= 2;
    return `<span class="vis-currency ${isBill ? 'bill' : 'coin'}">R$ ${val}</span>`;
  }).join('');
  return `<div class="vis-card vis-money-card" role="img" aria-label="${escHtml(visual.itemName)}: total de R$ ${visual.amount}, representando ${visual.percent}%">
    <div class="vis-chart-title">${escHtml(visual.itemName)} · Total R$ ${visual.amount},00</div>
    <div class="vis-coins-row">${coinsHtml}</div>
    <div class="vis-progress-mini">
      <div class="vis-progress-fill" style="width:${visual.percent}%;background:${colorForPercent(visual.percent)}"></div>
    </div>
    <div class="vis-caption">Fração destacada: ${visual.percent}%</div>
  </div>`;
}

export function renderProgressBarVisual(visual) {
  const col = colorForPercent(visual.percent);
  return `<div class="vis-card vis-progress-card" role="img" aria-label="Barra de progresso em ${visual.percent}% de ${escHtml(visual.totalLabel || '')}">
    <div class="vis-progress-top">
      <span>${escHtml(visual.partLabel || visual.percent + '%')}</span>
      <span>Total: ${escHtml(visual.totalLabel || '100%')}</span>
    </div>
    <div class="vis-progress-mini large">
      <div class="vis-progress-fill" style="width:${visual.percent}%;background:${col}"></div>
    </div>
    <div class="vis-caption">${visual.percent}% preenchido</div>
  </div>`;
}

export function renderGridVisual(visual) {
  const total = visual.totalCells || 10;
  const filled = visual.filledCells || 0;
  let cells = '';
  for (let i = 0; i < total; i++) {
    cells += `<span class="vis-grid-cell ${i < filled ? 'filled' : ''}"></span>`;
  }
  return `<div class="vis-card vis-grid-card" role="img" aria-label="Grade visual com ${filled} de ${total} blocos preenchidos. ${escHtml(visual.label || '')}">
    <div class="vis-grid-cells">${cells}</div>
    ${visual.label ? `<div class="vis-caption">${escHtml(visual.label)}</div>` : ''}
  </div>`;
}

export function renderCompareVisual(visual) {
  const l = visual.left;
  const r = visual.right;
  return `<div class="vis-card vis-compare-card" role="img" aria-label="Comparação entre ${escHtml(l.label)} (${l.pct}%) e ${escHtml(r.label)} (${r.pct}%)">
    <div class="vis-compare-col">
      ${renderTankSvg(l.pct, l.label, false)}
    </div>
    <div class="vis-compare-vs" aria-hidden="true">VS</div>
    <div class="vis-compare-col">
      ${renderTankSvg(r.pct, r.label, false)}
    </div>
  </div>`;
}

export function renderQuestionVisual(question) {
  const v = question.visual;
  if (!v) return '';
  if (v.kind === 'tank') {
    const hidePct = question.type === 'visual_match';
    return renderTankSvg(v.percent, v.label, hidePct);
  }
  if (v.kind === 'pie') return renderPiePartsSvg(v.parts, v.filled, v.color || '#2563eb', v.label);
  if (v.kind === 'piechart') return renderPieChartSvg(v.title, v.slices);
  if (v.kind === 'barchart') return renderBarChartSvg(v.title, v.bars);
  if (v.kind === 'pricetag') return renderPriceTagVisual(v);
  if (v.kind === 'money') return renderMoneyVisual(v);
  if (v.kind === 'bar') return renderProgressBarVisual(v);
  if (v.kind === 'grid') return renderGridVisual(v);
  if (v.kind === 'compare') return renderCompareVisual(v);
  return '';
}
