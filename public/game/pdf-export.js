/**
 * PDF Export Engine — Gerador PDF 1.4 puro em JavaScript (zero dependências externas)
 * Compatível com Chromebooks, offline, suporte completo a acentuação do Português (WinAnsiEncoding).
 * Gera relatórios individuais e relatórios gerais por turma prontos para impressão/arquivo escolar.
 */

import { SKILL_LABELS } from './firebase-db.js';

// Convert Unicode string to PDF literal string bytes in WinAnsiEncoding (Latin-1 safe)
function encodePdfText(input) {
  const str = String(input ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2192]/g, '->')
    .replace(/[\u2713]/g, 'OK')
    .replace(/[^\x20-\xFF]/g, ' ');

  let out = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code === 0x28 || code === 0x29 || code === 0x5c) {
      out += '\\' + str[i];
    } else if (code >= 0x20 && code <= 0x7e) {
      out += str[i];
    } else if (code >= 0xa0 && code <= 0xff) {
      out += '\\' + code.toString(8).padStart(3, '0');
    } else {
      out += ' ';
    }
  }
  return out;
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

class SimplePdfDoc {
  constructor() {
    this.pages = [];
    this.currentOps = [];
    this.y = 780;
    this.newPage();
  }

  newPage() {
    if (this.currentOps.length > 0) {
      this.pages.push(this.currentOps.join('\n'));
    }
    this.currentOps = [];
    this.y = 785;
  }

  ensureSpace(needed) {
    if (this.y - needed < 56) {
      this.newPage();
    }
  }

  rect(x, y, w, h, r, g, b) {
    this.currentOps.push(`q ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f Q`);
  }

  line(x1, y1, x2, y2, r = 0.8, g = 0.84, b = 0.89) {
    this.currentOps.push(`q ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG 0.8 w ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S Q`);
  }

  text(str, x, y, size = 10.5, bold = false, r = 0.06, g = 0.09, b = 0.16) {
    const font = bold ? '/F2' : '/F1';
    this.currentOps.push(
      `BT ${font} ${size} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${encodePdfText(str)}) Tj ET`
    );
  }

  addBanner(title, subtitle) {
    this.rect(36, 748, 523, 62, 0.063, 0.125, 0.227);
    this.rect(36, 745, 523, 4, 0.22, 0.74, 0.97);
    this.text(title, 50, 785, 16, true, 1, 1, 1);
    this.text(subtitle, 50, 764, 10, false, 0.82, 0.90, 0.98);
    this.y = 724;
  }

  addSectionTitle(title) {
    this.ensureSpace(34);
    this.y -= 8;
    this.text(title, 40, this.y, 12.5, true, 0.11, 0.30, 0.84);
    this.y -= 6;
    this.line(40, this.y, 555, this.y, 0.11, 0.30, 0.84);
    this.y -= 16;
  }

  addKeyValueRow(pairs) {
    this.ensureSpace(26);
    const colW = 515 / pairs.length;
    pairs.forEach((p, i) => {
      const x = 40 + i * colW;
      this.text(p.label, x, this.y, 8.5, true, 0.35, 0.42, 0.52);
      this.text(p.value, x, this.y - 13, 10.5, true, 0.06, 0.09, 0.16);
    });
    this.y -= 30;
  }

  addParagraph(str, size = 10) {
    const words = String(str || '').split(/\s+/);
    let line = '';
    const maxChars = 84;
    for (const w of words) {
      if ((line + ' ' + w).trim().length > maxChars) {
        this.ensureSpace(16);
        this.text(line.trim(), 40, this.y, size, false);
        this.y -= 14;
        line = w;
      } else {
        line = (line + ' ' + w).trim();
      }
    }
    if (line) {
      this.ensureSpace(16);
      this.text(line, 40, this.y, size, false);
      this.y -= 14;
    }
  }

  addSkillBarRow(label, correct, total) {
    this.ensureSpace(22);
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
    this.text(label.slice(0, 34), 40, this.y, 9.5, false);
    this.rect(250, this.y - 2, 180, 10, 0.89, 0.91, 0.94);
    const fillW = Math.max(2, (180 * pct) / 100);
    const col = pct >= 75 ? [0.02, 0.59, 0.41] : pct >= 50 ? [0.92, 0.65, 0.05] : [0.86, 0.15, 0.15];
    this.rect(250, this.y - 2, fillW, 10, col[0], col[1], col[2]);
    this.text(`${correct}/${total} (${pct}%)`, 442, this.y, 9.5, true);
    this.y -= 18;
  }

  addTableRow(cols, widths, isHeader = false) {
    this.ensureSpace(20);
    if (isHeader) {
      this.rect(40, this.y - 4, 515, 16, 0.94, 0.96, 0.98);
    }
    let x = 44;
    cols.forEach((val, idx) => {
      const maxChars = Math.max(4, Math.floor((widths[idx] - 6) / 5.2));
      const txt = String(val ?? '').slice(0, maxChars);
      this.text(txt, x, this.y, isHeader ? 8.5 : 8.5, isHeader);
      x += widths[idx];
    });
    this.y -= 16;
    this.line(40, this.y + 12, 555, this.y + 12, 0.9, 0.92, 0.95);
  }

  buildBytes() {
    if (this.currentOps.length > 0) {
      this.pages.push(this.currentOps.join('\n'));
      this.currentOps = [];
    }

    const objects = [];
    const addObj = (body) => {
      objects.push(body);
      return objects.length;
    };

    const font1Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const font2Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

    const pageIds = [];
    const pagesPlaceholderId = addObj(''); // filled below

    this.pages.forEach((streamStr, idx) => {
      const footer = `\nBT /F1 8 Tf 0.45 0.50 0.58 rg 1 0 0 1 40 28 Tm (${encodePdfText('Sala Tecnica: Missao Porcentagem - Relatorio Pedagogico Real (BNCC EF05MA06) | Pagina ' + (idx + 1) + '/' + this.pages.length)}) Tj ET`;
      const fullStream = streamStr + footer;
      const contentId = addObj(`<< /Length ${fullStream.length} >>\nstream\n${fullStream}\nendstream`);
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesPlaceholderId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font1Id} 0 R /F2 ${font2Id} 0 R >> >> /Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    });

    objects[pagesPlaceholderId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
    const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesPlaceholderId} 0 R >>`);

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach((obj, i) => {
      offsets.push(pdf.length);
      pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
    });

    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i < offsets.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) {
      bytes[i] = pdf.charCodeAt(i) & 0xff;
    }
    return bytes;
  }
}

export function buildIndividualReportPdfBytes(record) {
  const doc = new SimplePdfDoc();
  doc.addBanner(
    'RELATORIO INDIVIDUAL - MISSAO PORCENTAGEM',
    `Aluno: ${record.studentName} | Turma: ${record.classRoom} | ${record.grade}º Ano do Ensino Fundamental`
  );

  doc.addSectionTitle('1. Identificacao e Resumo da Sessao');
  doc.addKeyValueRow([
    { label: 'ALUNO(A)', value: record.studentName },
    { label: 'TURMA', value: record.classRoom },
    { label: 'ANO ESCOLAR', value: `${record.grade}º Ano` },
    { label: 'DATA E HORARIO', value: formatDatePtBr(record.clientDateIso) }
  ]);
  doc.addKeyValueRow([
    { label: 'FASE JOGADA', value: `Fase ${record.phaseNumber} de 10` },
    { label: 'FASES CONCLUIDAS', value: `${record.completedPhasesCount} / 10` },
    { label: 'TEMPO UTILIZADO', value: formatDuration(record.durationSeconds) },
    { label: 'PONTUACAO / ESTRELAS', value: `${record.score} pts (${record.stars} est.)` }
  ]);
  doc.addKeyValueRow([
    { label: 'QUESTOES RESPONDIDAS', value: String(record.totalQuestions) },
    { label: 'TOTAL DE ACERTOS', value: String(record.correctCount) },
    { label: 'TOTAL DE ERROS', value: String(record.wrongCount) },
    { label: 'APROVEITAMENTO', value: `${record.accuracyPercent}%` }
  ]);

  doc.addSectionTitle('2. Desempenho por Habilidade Pedagogica');
  const skills = record.skillBreakdown || {};
  const entries = Object.entries(skills);
  if (entries.length === 0) {
    doc.addParagraph('Nenhum dado de habilidade registrado nesta sessao.');
  } else {
    entries.forEach(([key, val]) => {
      doc.addSkillBarRow(SKILL_LABELS[key] || key, val.correct || 0, val.total || 0);
    });
  }

  doc.addSectionTitle('3. Fases Concluidas e Medalhas');
  const phasesStr = Array.isArray(record.completedPhases) && record.completedPhases.length > 0
    ? record.completedPhases.slice().sort((a, b) => a - b).map(p => `Fase ${p}`).join(', ')
    : `Fase ${record.phaseNumber}`;
  doc.addParagraph(`Fases concluidas: ${phasesStr}`);
  const medalsStr = Array.isArray(record.medalsEarned) && record.medalsEarned.length > 0
    ? record.medalsEarned.join(', ')
    : 'Nenhuma medalha registrada ainda.';
  doc.addParagraph(`Medalhas conquistadas: ${medalsStr}`);

  return doc.buildBytes();
}

export function buildClassReportPdfBytes(records, filterLabel = 'Todas as Turmas') {
  const doc = new SimplePdfDoc();
  doc.addBanner(
    'RELATORIO GERAL POR TURMA - MISSAO PORCENTAGEM',
    `Filtro: ${filterLabel} | Gerado em ${formatDatePtBr(new Date().toISOString())}`
  );

  const totalSessions = records.length;
  const totalQ = records.reduce((s, r) => s + (Number(r.totalQuestions) || 0), 0);
  const totalHits = records.reduce((s, r) => s + (Number(r.correctCount) || 0), 0);
  const totalMiss = records.reduce((s, r) => s + (Number(r.wrongCount) || 0), 0);
  const avgAcc = totalQ > 0 ? Math.round((totalHits / totalQ) * 100) : 0;
  const avgSec = totalSessions > 0
    ? Math.round(records.reduce((s, r) => s + (Number(r.durationSeconds) || 0), 0) / totalSessions)
    : 0;
  const uniqueStudents = new Set(records.map(r => `${r.studentName}|${r.classRoomNormalized}`)).size;

  doc.addSectionTitle('1. Indicadores Gerais da Turma');
  doc.addKeyValueRow([
    { label: 'PARTIDAS SALVAS', value: String(totalSessions) },
    { label: 'ALUNOS PARTICIPANTES', value: String(uniqueStudents) },
    { label: 'APROVEITAMENTO MEDIO', value: `${avgAcc}%` },
    { label: 'TEMPO MEDIO', value: formatDuration(avgSec) }
  ]);
  doc.addKeyValueRow([
    { label: 'TOTAL DE QUESTOES', value: String(totalQ) },
    { label: 'TOTAL DE ACERTOS', value: String(totalHits) },
    { label: 'TOTAL DE ERROS', value: String(totalMiss) },
    { label: 'REGISTROS REAIS', value: 'Firebase Firestore' }
  ]);

  // Aggregate skills across all class sessions
  const aggSkills = {};
  records.forEach(r => {
    Object.entries(r.skillBreakdown || {}).forEach(([k, v]) => {
      if (!aggSkills[k]) aggSkills[k] = { total: 0, correct: 0 };
      aggSkills[k].total += Number(v.total) || 0;
      aggSkills[k].correct += Number(v.correct) || 0;
    });
  });

  doc.addSectionTitle('2. Desempenho Consolidado por Habilidade');
  const skillEntries = Object.entries(aggSkills);
  if (skillEntries.length === 0) {
    doc.addParagraph('Sem registros de habilidades no filtro selecionado.');
  } else {
    skillEntries.forEach(([k, v]) => {
      doc.addSkillBarRow(SKILL_LABELS[k] || k, v.correct, v.total);
    });
  }

  doc.addSectionTitle('3. Registros Individuais Salvos');
  const widths = [92, 54, 42, 42, 52, 55, 58, 120];
  doc.addTableRow(['Aluno', 'Turma', 'Ano', 'Fase', 'Acertos', 'Aprov.', 'Tempo', 'Data/Hora'], widths, true);
  records.slice(0, 80).forEach(r => {
    doc.addTableRow([
      r.studentName || '-',
      r.classRoom || '-',
      `${r.grade || '-'}º`,
      `F${r.phaseNumber || '-'} (${r.completedPhasesCount || 0}/10)`,
      `${r.correctCount || 0}/${r.totalQuestions || 0}`,
      `${r.accuracyPercent ?? 0}%`,
      formatDuration(r.durationSeconds),
      formatDatePtBr(r.clientDateIso)
    ], widths, false);
  });

  return doc.buildBytes();
}

export function downloadPdfBytes(bytes, filename) {
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
