'use client';

import type { jsPDF as JsPDFType } from 'jspdf';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import {
  buildPdfFilename,
  detectPdfImageFormat,
  fitImageInBox,
  prepareFigcMatchSheetData,
  prepareTeamStatsPdfData,
  prepareTrainingPdfData,
  sanitizePdfText,
  type FigcMatchSheetParams,
  type PdfTrainingVariant,
  type TeamStatsPdfParams,
  type TrainingPdfParams,
} from './pdf-export-data';
import { measureImageDataUrl } from './team-logo';

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN_X = 12;
const MARGIN_TOP = 12;
const MARGIN_BOTTOM = 16;
const CONTENT_W = PAGE_W - MARGIN_X * 2; // 186mm

// Palette sobria leggibile sia a colori che in stampa B/N
const COLORS = {
  ink: [17, 24, 39] as const, // slate-900
  muted: [100, 116, 139] as const, // slate-500
  accent: [15, 118, 110] as const, // teal-700
  accentSoft: [240, 253, 250] as const, // teal-50
  rowAlt: [248, 250, 252] as const, // slate-50
  border: [203, 213, 225] as const, // slate-300
  borderDark: [71, 85, 105] as const, // slate-600
  white: [255, 255, 255] as const,
  green: [21, 128, 61] as const,
  amber: [180, 83, 9] as const,
  red: [185, 28, 28] as const,
};

type Rgb = readonly [number, number, number];

function setFill(doc: JsPDFType, c: Rgb) {
  doc.setFillColor(c[0], c[1], c[2]);
}

function setStroke(doc: JsPDFType, c: Rgb) {
  doc.setDrawColor(c[0], c[1], c[2]);
}

function setInk(doc: JsPDFType, c: Rgb) {
  doc.setTextColor(c[0], c[1], c[2]);
}

function ensureSpace(doc: JsPDFType, currentY: number, needed: number): number {
  if (currentY + needed > PAGE_H - MARGIN_BOTTOM) {
    doc.addPage();
    return MARGIN_TOP;
  }
  return currentY;
}

interface ResolvedPdfLogo {
  dataUrl: string;
  format: 'PNG' | 'JPEG';
  width: number;
  height: number;
}

async function resolveLogoForPdf(
  teamLogo?: string,
): Promise<ResolvedPdfLogo | null> {
  const format = detectPdfImageFormat(teamLogo);
  if (!format || !teamLogo) return null;
  const dims = await measureImageDataUrl(teamLogo);
  if (!dims) return null;
  return {
    dataUrl: teamLogo,
    format,
    width: dims.width,
    height: dims.height,
  };
}

function drawHeaderBanner(
  doc: JsPDFType,
  title: string,
  subtitle: string,
  metaRightTop: string,
  metaRightBottom?: string,
  badgeText?: string,
  logo?: ResolvedPdfLogo | null,
): number {
  const bannerH = 22;
  setFill(doc, COLORS.ink);
  doc.roundedRect(MARGIN_X, MARGIN_TOP, CONTENT_W, bannerH, 2.5, 2.5, 'F');

  // Accent bar sinistra
  setFill(doc, COLORS.accent);
  doc.rect(MARGIN_X, MARGIN_TOP + 2, 2.5, bannerH - 4, 'F');

  let textStartX = MARGIN_X + 6;
  if (logo) {
    const boxX = MARGIN_X + 5;
    const boxY = MARGIN_TOP + 3;
    const boxSize = 16;
    const pad = 1.2;
    setFill(doc, COLORS.white);
    doc.roundedRect(boxX, boxY, boxSize, boxSize, 2, 2, 'F');
    const fitted = fitImageInBox(
      logo.width,
      logo.height,
      boxSize - pad * 2,
      boxSize - pad * 2,
    );
    try {
      doc.addImage(
        logo.dataUrl,
        logo.format,
        boxX + pad + fitted.offsetX,
        boxY + pad + fitted.offsetY,
        fitted.w,
        fitted.h,
      );
    } catch {
      // Ignora immagini corrotte senza bloccare la generazione del PDF
    }
    textStartX = MARGIN_X + 24;
  }

  // Titolo
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  setInk(doc, COLORS.white);
  const safeTitle = sanitizePdfText(title);
  doc.text(safeTitle, textStartX, MARGIN_TOP + 9.5);

  if (badgeText) {
    const titleW = doc.getTextWidth(safeTitle);
    const badgeX = Math.min(textStartX + titleW + 4, PAGE_W - MARGIN_X - 58);
    doc.setFontSize(7);
    const safeBadge = sanitizePdfText(badgeText);
    const badgeW = doc.getTextWidth(safeBadge) + 5;
    setFill(doc, COLORS.accent);
    doc.roundedRect(badgeX, MARGIN_TOP + 4.8, badgeW, 5.2, 1.2, 1.2, 'F');
    setInk(doc, COLORS.white);
    doc.text(safeBadge, badgeX + 2.5, MARGIN_TOP + 8.5);
  }

  // Sottotitolo
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(sanitizePdfText(subtitle), textStartX, MARGIN_TOP + 16);

  // Meta destra
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  setInk(doc, COLORS.white);
  doc.text(sanitizePdfText(metaRightTop), PAGE_W - MARGIN_X - 4, MARGIN_TOP + 9.5, {
    align: 'right',
  });
  if (metaRightBottom) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(203, 213, 225);
    doc.text(
      sanitizePdfText(metaRightBottom),
      PAGE_W - MARGIN_X - 4,
      MARGIN_TOP + 16,
      { align: 'right' },
    );
  }

  return MARGIN_TOP + bannerH + 5;
}

function drawSectionTitle(doc: JsPDFType, y: number, title: string): number {
  const nextY = ensureSpace(doc, y, 10);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  setInk(doc, COLORS.ink);
  doc.text(sanitizePdfText(title).toUpperCase(), MARGIN_X, nextY + 3.5);
  setStroke(doc, COLORS.accent);
  doc.setLineWidth(0.6);
  doc.line(MARGIN_X, nextY + 5, PAGE_W - MARGIN_X, nextY + 5);
  return nextY + 7.5;
}

function drawKpiRow(
  doc: JsPDFType,
  y: number,
  items: Array<{ label: string; value: string; sub?: string }>,
): number {
  const gap = 2.5;
  const cardW = (CONTENT_W - gap * (items.length - 1)) / items.length;
  const cardH = 15.5;

  items.forEach((item, idx) => {
    const x = MARGIN_X + idx * (cardW + gap);
    setFill(doc, COLORS.rowAlt);
    setStroke(doc, COLORS.border);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, y, cardW, cardH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    setInk(doc, COLORS.muted);
    doc.text(sanitizePdfText(item.label).toUpperCase(), x + 3, y + 4.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    setInk(doc, COLORS.ink);
    const maxW = cardW - 6;
    const fitted = doc.splitTextToSize(sanitizePdfText(item.value), maxW)[0] || '';
    doc.text(fitted, x + 3, y + 10);

    if (item.sub) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.2);
      setInk(doc, COLORS.muted);
      const subFitted = doc.splitTextToSize(sanitizePdfText(item.sub), maxW)[0] || '';
      doc.text(subFitted, x + 3, y + 13.7);
    }
  });

  return y + cardH + 5;
}

interface TableColumn {
  header: string;
  width: number;
  align?: 'left' | 'center' | 'right';
}

interface TableOptions {
  rowHeight?: number;
  headerHeight?: number;
  fontSize?: number;
  headerFontSize?: number;
  zebra?: boolean;
  gridBorder?: boolean;
  textColorFn?: (rowIndex: number, colIndex: number, cellText: string) => Rgb | null;
}

function drawTable(
  doc: JsPDFType,
  startY: number,
  columns: TableColumn[],
  rows: string[][],
  opts: TableOptions = {},
): number {
  const headerH = opts.headerHeight ?? 7;
  const minRowH = opts.rowHeight ?? 6.5;
  const fontSize = opts.fontSize ?? 7.8;
  const headerFontSize = opts.headerFontSize ?? 6.8;
  const zebra = opts.zebra ?? true;
  const gridBorder = opts.gridBorder ?? false;

  const drawHeader = (curY: number): number => {
    setFill(doc, COLORS.ink);
    doc.rect(MARGIN_X, curY, CONTENT_W, headerH, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(headerFontSize);
    setInk(doc, COLORS.white);

    let x = MARGIN_X;
    columns.forEach((col) => {
      const tx =
        col.align === 'center'
          ? x + col.width / 2
          : col.align === 'right'
            ? x + col.width - 2
            : x + 2;
      doc.text(sanitizePdfText(col.header).toUpperCase(), tx, curY + headerH * 0.65, {
        align: col.align || 'left',
      });
      if (gridBorder) {
        setStroke(doc, COLORS.borderDark);
        doc.setLineWidth(0.2);
        doc.rect(x, curY, col.width, headerH, 'S');
      }
      x += col.width;
    });

    return curY + headerH;
  };

  let y = ensureSpace(doc, startY, headerH + minRowH);
  y = drawHeader(y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);

  rows.forEach((row, rIdx) => {
    const wrappedCells = columns.map((col, cIdx) => {
      const txt = sanitizePdfText(row[cIdx] ?? '');
      if (!txt) return [''];
      return doc.splitTextToSize(txt, Math.max(col.width - 3.5, 4)) as string[];
    });

    const maxLines = Math.max(1, ...wrappedCells.map((lines) => lines.length));
    const lineH = fontSize * 0.45;
    const rowH = Math.max(minRowH, maxLines * lineH + 2.8);

    if (y + rowH > PAGE_H - MARGIN_BOTTOM) {
      doc.addPage();
      y = drawHeader(MARGIN_TOP);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fontSize);
    }

    if (zebra && rIdx % 2 === 1) {
      setFill(doc, COLORS.rowAlt);
      doc.rect(MARGIN_X, y, CONTENT_W, rowH, 'F');
    } else {
      setFill(doc, COLORS.white);
      doc.rect(MARGIN_X, y, CONTENT_W, rowH, 'F');
    }

    setStroke(doc, gridBorder ? COLORS.borderDark : COLORS.border);
    doc.setLineWidth(gridBorder ? 0.2 : 0.15);

    let x = MARGIN_X;
    columns.forEach((col, cIdx) => {
      const lines = wrappedCells[cIdx];
      const rawText = row[cIdx] ?? '';
      const customColor = opts.textColorFn?.(rIdx, cIdx, rawText) ?? null;
      setInk(doc, customColor ?? COLORS.ink);
      doc.setFont('helvetica', customColor ? 'bold' : 'normal');
      doc.setFontSize(fontSize);

      if (gridBorder) {
        doc.rect(x, y, col.width, rowH, 'S');
      }

      const startTextY =
        maxLines === 1 ? y + rowH * 0.62 : y + 3.4;

      lines.forEach((line, lIdx) => {
        const tx =
          col.align === 'center'
            ? x + col.width / 2
            : col.align === 'right'
              ? x + col.width - 2
              : x + 2;
        doc.text(line, tx, startTextY + lIdx * lineH, {
          align: col.align || 'left',
        });
      });

      x += col.width;
    });

    if (!gridBorder) {
      setStroke(doc, COLORS.border);
      doc.setLineWidth(0.15);
      doc.line(MARGIN_X, y + rowH, PAGE_W - MARGIN_X, y + rowH);
    }

    y += rowH;
  });

  return y + 4;
}

function drawFooterPageNumbers(doc: JsPDFType, customLeft?: string) {
  const totalPages = doc.getNumberOfPages();
  const todayStr = format(new Date(), 'dd/MM/yyyy', { locale: it });
  const leftText = sanitizePdfText(
    customLeft || `PitchMan - Generato il ${todayStr}`,
  );

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const lineY = PAGE_H - 11;
    setStroke(doc, COLORS.border);
    doc.setLineWidth(0.2);
    doc.line(MARGIN_X, lineY, PAGE_W - MARGIN_X, lineY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    setInk(doc, COLORS.muted);
    doc.text(leftText, MARGIN_X, PAGE_H - 7);
    doc.text(`Pag. ${i} / ${totalPages}`, PAGE_W - MARGIN_X, PAGE_H - 7, {
      align: 'right',
    });
  }
}

async function deliverPdfBlob(
  blob: Blob,
  filename: string,
  shareTitle: string,
  shareText: string,
): Promise<'shared' | 'downloaded'> {
  if (
    typeof navigator !== 'undefined' &&
    'share' in navigator &&
    typeof navigator.canShare === 'function'
  ) {
    try {
      const file = new File([blob], filename, { type: 'application/pdf' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: shareTitle,
          text: shareText,
        });
        return 'shared';
      }
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return 'shared';
      // Altro errore di condivisione: fallback al download classico
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}

// ── 1. Seduta di Allenamento (Ridotta / Completa) ─────────────

export async function exportTrainingSessionPdf(
  params: TrainingPdfParams,
  variant: PdfTrainingVariant,
): Promise<'shared' | 'downloaded'> {
  const data = prepareTrainingPdfData(params);
  const [{ jsPDF }, logo] = await Promise.all([
    import('jspdf'),
    resolveLogoForPdf(params.teamLogo),
  ]);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const isCompact = variant === 'ridotta';
  const subtitleParts = [data.teamName, data.seasonName].filter(Boolean);
  let y = drawHeaderBanner(
    doc,
    `Seduta #${data.sessionNumber}`,
    subtitleParts.join(' - '),
    data.dateLabel,
    `Focus: ${data.focus}`,
    isCompact ? 'RIDOTTA' : 'COMPLETA',
    logo,
  );

  y = drawKpiRow(doc, y, [
    { label: 'Focus Seduta', value: data.focus },
    { label: 'Durata Totale', value: `${data.totalDurationMinutes} min` },
    { label: 'Esercitazioni', value: String(data.exerciseCount) },
    {
      label: 'Presenze',
      value: `${data.attendedCount} / ${data.totalPlayers}`,
      sub: `${data.presentCount} pres - ${data.lateCount} rit - ${data.absentCount} ass`,
    },
  ]);

  if (isCompact) {
    // Versione campo: 1 pagina compatta
    y = drawSectionTitle(doc, y, 'Programma della Seduta');
    if (data.exercises.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      setInk(doc, COLORS.muted);
      doc.text('Nessuna esercitazione associata alla seduta.', MARGIN_X, y + 4);
      y += 10;
    } else {
      y = drawTable(
        doc,
        y,
        [
          { header: '#', width: 10, align: 'center' },
          { header: 'Esercitazione', width: 82 },
          { header: 'Focus', width: 42 },
          { header: 'Durata', width: 24, align: 'center' },
          { header: 'Giocatori', width: 28, align: 'center' },
        ],
        data.exercises.map((ex) => [
          String(ex.order),
          ex.name,
          ex.focusLabel,
          ex.durationLabel,
          ex.playerCountLabel,
        ]),
        { rowHeight: 7, fontSize: 8 },
      );
    }

    if (data.notes) {
      y = drawSectionTitle(doc, y, 'Note del Mister');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      setInk(doc, COLORS.ink);
      const noteLines = doc.splitTextToSize(data.notes, CONTENT_W - 6) as string[];
      const maxNoteLines = Math.min(noteLines.length, 10);
      const boxH = maxNoteLines * 3.9 + 5;
      y = ensureSpace(doc, y, boxH + 4);
      setFill(doc, COLORS.rowAlt);
      setStroke(doc, COLORS.border);
      doc.setLineWidth(0.25);
      doc.roundedRect(MARGIN_X, y, CONTENT_W, boxH, 1.5, 1.5, 'FD');
      doc.text(noteLines.slice(0, maxNoteLines), MARGIN_X + 3, y + 4.5);
      y += boxH + 5;
    }

    y = drawSectionTitle(doc, y, 'Riepilogo Presenze Rapido');
    const summaryLines: Array<{ label: string; text: string; color: Rgb }> = [
      {
        label: `In Ritardo (${data.lateCount}):`,
        text: data.lateNames.length > 0 ? data.lateNames.join(', ') : 'Nessuno',
        color: COLORS.amber,
      },
      {
        label: `Assenti (${data.absentCount}):`,
        text: data.absentNames.length > 0 ? data.absentNames.join(', ') : 'Nessuno',
        color: COLORS.red,
      },
    ];
    summaryLines.forEach((line) => {
      y = ensureSpace(doc, y, 8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      setInk(doc, line.color);
      doc.text(line.label, MARGIN_X, y + 3.5);
      doc.setFont('helvetica', 'normal');
      setInk(doc, COLORS.ink);
      const wrapped = doc.splitTextToSize(line.text, CONTENT_W - 28) as string[];
      doc.text(wrapped, MARGIN_X + 26, y + 3.5);
      y += Math.max(5.5, wrapped.length * 3.8 + 1.5);
    });
  } else {
    // Versione staff: scheda completa con descrizioni, obiettivi e lista presenze
    if (data.notes) {
      y = drawSectionTitle(doc, y, 'Note del Mister');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      setInk(doc, COLORS.ink);
      const noteLines = doc.splitTextToSize(data.notes, CONTENT_W - 6) as string[];
      const boxH = noteLines.length * 4 + 5;
      y = ensureSpace(doc, y, boxH + 4);
      setFill(doc, COLORS.rowAlt);
      setStroke(doc, COLORS.border);
      doc.setLineWidth(0.25);
      doc.roundedRect(MARGIN_X, y, CONTENT_W, boxH, 1.5, 1.5, 'FD');
      doc.text(noteLines, MARGIN_X + 3, y + 4.5);
      y += boxH + 5;
    }

    y = drawSectionTitle(doc, y, 'Dettaglio Esercitazioni');
    if (data.exercises.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      setInk(doc, COLORS.muted);
      doc.text('Nessuna esercitazione associata alla seduta.', MARGIN_X, y + 4);
      y += 10;
    } else {
      data.exercises.forEach((ex) => {
        const descLines = ex.description
          ? (doc.splitTextToSize(ex.description, CONTENT_W - 8) as string[])
          : [];
        const objLines = ex.objectives
          ? (doc.splitTextToSize(`Obiettivi: ${ex.objectives}`, CONTENT_W - 8) as string[])
          : [];
        const bodyH =
          (objLines.length > 0 ? objLines.length * 3.8 + 2.5 : 0) +
          (descLines.length > 0 ? descLines.length * 3.8 + 2 : 0);
        const cardH = Math.max(15, 11.5 + bodyH + 2);

        y = ensureSpace(doc, y, Math.min(cardH + 3, 60));

        setFill(doc, COLORS.white);
        setStroke(doc, COLORS.border);
        doc.setLineWidth(0.25);
        doc.roundedRect(MARGIN_X, y, CONTENT_W, cardH, 1.8, 1.8, 'FD');

        // Header card esercizio
        setFill(doc, COLORS.accentSoft);
        doc.roundedRect(MARGIN_X + 0.2, y + 0.2, CONTENT_W - 0.4, 8.2, 1.6, 1.6, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.8);
        setInk(doc, COLORS.ink);
        doc.text(`${ex.order}. ${ex.name}`, MARGIN_X + 3.5, y + 5.5);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.2);
        setInk(doc, COLORS.accent);
        const meta = `${ex.durationLabel}  |  ${ex.focusLabel}  |  ${ex.playerCountLabel}`;
        doc.text(meta, PAGE_W - MARGIN_X - 3.5, y + 5.4, { align: 'right' });

        let innerY = y + 12;
        if (objLines.length > 0) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.6);
          setInk(doc, COLORS.ink);
          doc.text(objLines, MARGIN_X + 3.5, innerY);
          innerY += objLines.length * 3.8 + 2;
        }
        if (descLines.length > 0) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.6);
          setInk(doc, COLORS.ink);
          doc.text(descLines, MARGIN_X + 3.5, innerY);
        } else if (objLines.length === 0) {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(7.4);
          setInk(doc, COLORS.muted);
          doc.text('Nessuna descrizione inserita.', MARGIN_X + 3.5, innerY);
        }

        y += cardH + 3.2;
      });
    }

    y = drawSectionTitle(doc, y + 1, 'Foglio Presenze Completo');
    y = drawTable(
      doc,
      y,
      [
        { header: 'Atleta', width: 112 },
        { header: 'Ruolo', width: 32, align: 'center' },
        { header: 'Stato', width: 42, align: 'center' },
      ],
      data.attendanceRows.map((r) => [r.name, r.role, r.statusLabel]),
      {
        rowHeight: 5.8,
        fontSize: 7.5,
        textColorFn: (_r, c, txt) => {
          if (c !== 2) return null;
          if (txt === 'Presente') return COLORS.green;
          if (txt === 'Ritardo') return COLORS.amber;
          if (txt === 'Assente') return COLORS.red;
          return null;
        },
      },
    );
  }

  drawFooterPageNumbers(
    doc,
    `PitchMan - Seduta #${data.sessionNumber} (${isCompact ? 'Ridotta' : 'Completa'}) - ${data.dateLabel}`,
  );

  const filename = buildPdfFilename('seduta', [
    data.sessionNumber,
    variant,
    data.dateSlug || data.dateLabel,
  ]);
  const blob = doc.output('blob');
  return deliverPdfBlob(
    blob,
    filename,
    `Seduta #${data.sessionNumber} - ${data.dateLabel}`,
    `Scheda allenamento (${isCompact ? 'ridotta' : 'completa'}) - ${data.teamName}`,
  );
}

// ── 2. Distinta Gara Standard FIGC (1 pagina A4) ──────────────

export async function exportFigcMatchSheetPdf(
  params: FigcMatchSheetParams,
): Promise<'shared' | 'downloaded'> {
  const data = prepareFigcMatchSheetData(params);
  const [{ jsPDF }, logo] = await Promise.all([
    import('jspdf'),
    resolveLogoForPdf(params.teamLogo),
  ]);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  let y = drawHeaderBanner(
    doc,
    'Distinta di Gara',
    `${data.teamName}${data.seasonName ? ` - ${data.seasonName}` : ''}`,
    data.dateLabel,
    data.competitionLabel,
    'STANDARD FIGC',
    logo,
  );

  // Box riepilogo gara
  setFill(doc, COLORS.rowAlt);
  setStroke(doc, COLORS.borderDark);
  doc.setLineWidth(0.3);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, 18, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  setInk(doc, COLORS.muted);
  doc.text('INCONTRO (CASA - TRASFERTA)', MARGIN_X + 3, y + 4.5);
  doc.text('MODULO', MARGIN_X + 122, y + 4.5);
  doc.text('CAMPO / SEDE', MARGIN_X + 148, y + 4.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  setInk(doc, COLORS.ink);
  const matchTitle = doc.splitTextToSize(
    `${data.homeTeam}  vs  ${data.awayTeam}`,
    115,
  )[0] || '';
  doc.text(matchTitle, MARGIN_X + 3, y + 10.2);
  doc.text(data.formation, MARGIN_X + 122, y + 10.2);
  doc.text(data.venueLabel, MARGIN_X + 148, y + 10.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  setInk(doc, COLORS.muted);
  doc.text(
    `Ora inizio: ________    Impianto / Localita: ____________________________________________    Arbitro: ________________________`,
    MARGIN_X + 3,
    y + 15.5,
  );
  y += 22.5;

  const figcCols: TableColumn[] = [
    { header: 'N.', width: 10, align: 'center' },
    { header: 'Cognome e Nome', width: 66 },
    { header: 'Ruolo', width: 16, align: 'center' },
    { header: 'Data Nascita', width: 26, align: 'center' },
    { header: 'N. Tessera / Doc.', width: 40, align: 'center' },
    { header: 'Note (C / VC)', width: 28, align: 'center' },
  ];

  // Tabella 1: Titolari (1-11)
  y = drawSectionTitle(doc, y, 'Calciatori Titolari (1 - 11)');
  y = drawTable(
    doc,
    y,
    figcCols,
    data.startersRows.map((r) => [
      String(r.jerseyNumber),
      r.fullName,
      r.role,
      '',
      '',
      '',
    ]),
    {
      rowHeight: 6.4,
      headerHeight: 6.2,
      fontSize: 7.8,
      headerFontSize: 6.5,
      zebra: false,
      gridBorder: true,
    },
  );

  // Tabella 2: A Disposizione / Panchina (12-20)
  y = drawSectionTitle(doc, y + 1, 'Calciatori di Riserva / A Disposizione (12 - 20)');
  y = drawTable(
    doc,
    y,
    figcCols,
    data.substituteRows.map((r) => [
      String(r.jerseyNumber),
      r.fullName,
      r.role,
      '',
      '',
      '',
    ]),
    {
      rowHeight: 6.2,
      headerHeight: 6.2,
      fontSize: 7.8,
      headerFontSize: 6.5,
      zebra: false,
      gridBorder: true,
    },
  );

  // Spazio extra per eventuali aggiunte / note a penna + Staff Tecnico
  y = drawSectionTitle(doc, y + 1.5, 'Staff Tecnico, Dirigenti e Firme');

  const sigBoxH = 44;
  setFill(doc, COLORS.white);
  setStroke(doc, COLORS.borderDark);
  doc.setLineWidth(0.3);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, sigBoxH, 1.5, 1.5, 'FD');

  // Separatore verticale centrale
  const midX = MARGIN_X + CONTENT_W / 2;
  doc.line(midX, y + 2, midX, y + sigBoxH - 2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  setInk(doc, COLORS.ink);

  const leftRows = [
    'Allenatore:',
    'Vice Allenatore / Prep.:',
    'Dirigente Accompagnatore:',
    'Assistente di Parte:',
  ];
  leftRows.forEach((label, idx) => {
    const ry = y + 8.5 + idx * 9.5;
    doc.setFont('helvetica', 'bold');
    doc.text(label, MARGIN_X + 3.5, ry);
    setStroke(doc, COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_X + 38, ry + 0.5, midX - 4, ry + 0.5);
  });

  const rightRows = [
    'Capitano (N. ____):',
    'Vice Capitano (N. ____):',
    'Firma Dirigente:',
    'Visto Arbitro / Data:',
  ];
  rightRows.forEach((label, idx) => {
    const ry = y + 8.5 + idx * 9.5;
    doc.setFont('helvetica', 'bold');
    doc.text(label, midX + 3.5, ry);
    setStroke(doc, COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(midX + 38, ry + 0.5, PAGE_W - MARGIN_X - 4, ry + 0.5);
  });

  y += sigBoxH + 4;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.8);
  setInk(doc, COLORS.muted);
  doc.text(
    'Nota: verificare sempre numeri di maglia, date di nascita, tessere federali e documenti di identita prima della consegna al Direttore di Gara.',
    MARGIN_X,
    y + 2,
  );

  drawFooterPageNumbers(
    doc,
    `PitchMan - Distinta Gara ${data.homeTeam} vs ${data.awayTeam} (${data.dateLabel})`,
  );

  const filename = buildPdfFilename('distinta-figc', [
    data.opponent,
    data.dateSlug || data.dateLabel,
  ]);
  const blob = doc.output('blob');
  return deliverPdfBlob(
    blob,
    filename,
    `Distinta FIGC - ${data.homeTeam} vs ${data.awayTeam}`,
    `Distinta gara ${data.competitionLabel} del ${data.dateLabel}`,
  );
}

// ── 3. Report Statistiche Squadra PDF ─────────────────────────

export async function exportTeamStatsPdf(
  params: TeamStatsPdfParams,
): Promise<'shared' | 'downloaded'> {
  const data = prepareTeamStatsPdfData(params);
  const [{ jsPDF }, logo] = await Promise.all([
    import('jspdf'),
    resolveLogoForPdf(params.teamLogo),
  ]);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const subtitleParts = [data.teamName, data.seasonName].filter(Boolean);
  let y = drawHeaderBanner(
    doc,
    'Report Statistiche',
    subtitleParts.join(' - '),
    data.filterLabel,
    `Gare disputate: ${data.overall.matchesPlayed}`,
    'STAGIONE',
    logo,
  );

  y = drawSectionTitle(doc, y, 'Riepilogo Stagionale');
  y = drawKpiRow(doc, y, [
    {
      label: 'Gare',
      value: String(data.overall.matchesPlayed),
      sub: `${data.overall.winRatePctLabel} vittorie`,
    },
    {
      label: 'V - N - P',
      value: `${data.overall.wins} - ${data.overall.draws} - ${data.overall.losses}`,
    },
    {
      label: 'Gol Fatti / Subiti',
      value: `${data.overall.goalsFor} / ${data.overall.goalsAgainst}`,
      sub: `Diff. Reti: ${data.overall.goalDiffLabel}`,
    },
    {
      label: 'Punti',
      value: String(data.overall.points),
      sub: `Media: ${data.overall.pointsPerGameLabel}/gara`,
    },
    {
      label: 'Medie Gol',
      value: `${data.overall.goalsForPerGameLabel} / ${data.overall.goalsAgainstPerGameLabel}`,
      sub: 'GF / GS a partita',
    },
  ]);

  // Casa vs Trasferta
  const splitRows = [data.overall, data.home, data.away]
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .map((r) => [
      r.label,
      String(r.matchesPlayed),
      String(r.wins),
      String(r.draws),
      String(r.losses),
      String(r.goalsFor),
      String(r.goalsAgainst),
      r.goalDiffLabel,
      r.pointsPerGameLabel,
    ]);

  y = drawSectionTitle(doc, y, 'Rendimento Casa vs Trasferta');
  y = drawTable(
    doc,
    y,
    [
      { header: 'Sede', width: 42 },
      { header: 'G', width: 16, align: 'center' },
      { header: 'V', width: 16, align: 'center' },
      { header: 'N', width: 16, align: 'center' },
      { header: 'P', width: 16, align: 'center' },
      { header: 'GF', width: 18, align: 'center' },
      { header: 'GS', width: 18, align: 'center' },
      { header: 'DR', width: 20, align: 'center' },
      { header: 'Pt/G', width: 24, align: 'center' },
    ],
    splitRows,
    { rowHeight: 6.2, fontSize: 7.8 },
  );

  // Fasce minutaggio gol
  if (data.intervals.length > 0) {
    y = drawSectionTitle(doc, y, 'Gol Fatti e Subiti per Fascia di Minutaggio');
    y = drawTable(
      doc,
      y,
      [
        { header: 'Fascia Minuti', width: 78 },
        { header: 'Gol Fatti', width: 36, align: 'center' },
        { header: 'Gol Subiti', width: 36, align: 'center' },
        { header: 'Saldo', width: 36, align: 'center' },
      ],
      data.intervals.map((iv) => {
        const diff = iv.goalsFor - iv.goalsAgainst;
        return [
          iv.label,
          String(iv.goalsFor),
          String(iv.goalsAgainst),
          diff > 0 ? `+${diff}` : String(diff),
        ];
      }),
      {
        rowHeight: 5.8,
        fontSize: 7.5,
        textColorFn: (_r, c, txt) => {
          if (c !== 3) return null;
          if (txt.startsWith('+')) return COLORS.green;
          if (txt.startsWith('-')) return COLORS.red;
          return null;
        },
      },
    );
  }

  // Statistiche avanzate (opzionali)
  if (data.advancedHighlights.length > 0) {
    y = drawSectionTitle(doc, y, 'Statistiche Avanzate');
    const gap = 3;
    const colW = (CONTENT_W - gap) / 2;
    const cardH = 14.5;

    for (let i = 0; i < data.advancedHighlights.length; i += 2) {
      y = ensureSpace(doc, y, cardH + 3);
      for (let j = 0; j < 2; j++) {
        const item = data.advancedHighlights[i + j];
        if (!item) continue;
        const x = MARGIN_X + j * (colW + gap);
        setFill(doc, COLORS.rowAlt);
        setStroke(doc, COLORS.border);
        doc.setLineWidth(0.25);
        doc.roundedRect(x, y, colW, cardH, 1.5, 1.5, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.4);
        setInk(doc, COLORS.accent);
        doc.text(item.title.toUpperCase(), x + 3, y + 4.3);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        setInk(doc, COLORS.ink);
        const val = doc.splitTextToSize(item.value, colW - 6)[0] || '';
        doc.text(val, x + 3, y + 8.9);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.6);
        setInk(doc, COLORS.muted);
        const det = doc.splitTextToSize(item.detail, colW - 6)[0] || '';
        doc.text(det, x + 3, y + 12.6);
      }
      y += cardH + 2.8;
    }
    y += 2;
  }

  // Classifica giocatori
  y = drawSectionTitle(doc, y, 'Classifica e Utilizzo Giocatori');
  if (data.leaderboardRows.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    setInk(doc, COLORS.muted);
    doc.text('Nessun dato giocatore disponibile per il filtro selezionato.', MARGIN_X, y + 4);
  } else {
    drawTable(
      doc,
      y,
      [
        { header: '#', width: 8, align: 'center' },
        { header: 'Giocatore', width: 62 },
        { header: 'Pres', width: 13, align: 'center' },
        { header: 'Tit', width: 12, align: 'center' },
        { header: 'Sub', width: 12, align: 'center' },
        { header: 'Pan', width: 12, align: 'center' },
        { header: 'Min/G', width: 15, align: 'center' },
        { header: 'Gol', width: 13, align: 'center' },
        { header: 'Ass', width: 13, align: 'center' },
        { header: 'Amm', width: 13, align: 'center' },
        { header: 'Esp', width: 13, align: 'center' },
      ],
      data.leaderboardRows.map((r) => [
        String(r.rank),
        r.name,
        String(r.appearances),
        String(r.starts),
        String(r.subs),
        String(r.bench),
        `${r.avgMinutes}'`,
        String(r.goals),
        String(r.assists),
        String(r.yellowCards),
        String(r.redCards),
      ]),
      { rowHeight: 5.8, fontSize: 7.4, headerFontSize: 6.4 },
    );
  }

  drawFooterPageNumbers(
    doc,
    `PitchMan - Statistiche ${data.teamName} (${data.filterLabel})`,
  );

  const filename = buildPdfFilename('statistiche', [
    data.filterSlug,
    data.seasonName || 'stagione',
  ]);
  const blob = doc.output('blob');
  return deliverPdfBlob(
    blob,
    filename,
    `Statistiche ${data.teamName} (${data.filterLabel})`,
    `Report statistiche ${data.seasonName || ''} - ${data.filterLabel}`,
  );
}
