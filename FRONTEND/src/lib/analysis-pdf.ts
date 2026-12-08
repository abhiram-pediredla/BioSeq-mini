import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { AnalysisResult } from "@/lib/analysis-types";

type PdfColor = [number, number, number];

declare module "jspdf" {
  interface jsPDF {
    lastAutoTable?: { finalY: number };
  }
}

const COLORS = {
  navy: [22, 32, 46] as PdfColor,
  ink: [35, 47, 60] as PdfColor,
  muted: [102, 117, 132] as PdfColor,
  border: [218, 226, 231] as PdfColor,
  stripe: [244, 248, 249] as PdfColor,
  mint: [48, 190, 160] as PdfColor,
  white: [255, 255, 255] as PdfColor,
} as const;

const BASE_COLORS: Record<string, PdfColor> = {
  A: [58, 158, 111],
  T: [206, 84, 78],
  G: [198, 151, 53],
  C: [55, 139, 187],
};

const MARGIN = 16;
const FOOTER_SPACE = 17;

export function createAnalysisPdf(result: AnalysisResult, createdAt = new Date()) {
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const contentWidth = pageWidth - MARGIN * 2;
  const isRNA = result.input_type === "RNA";
  const displayBases = (sequence: string) => (isRNA ? sequence.replace(/T/g, "U") : sequence);
  const generatedAt = new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  }).format(createdAt);
  let cursorY = 32;
  let sectionIndex = 0;

  function drawHeader() {
    pdf.setFillColor(...COLORS.navy);
    pdf.rect(0, 0, pageWidth, 24, "F");
    pdf.setFillColor(...COLORS.mint);
    pdf.roundedRect(MARGIN, 6, 7, 9, 1.5, 1.5, "F");
    pdf.setTextColor(...COLORS.navy);
    pdf.setFont("courier", "bold");
    pdf.setFontSize(9);
    pdf.text("B", MARGIN + 2.2, 12.5);
    pdf.setTextColor(...COLORS.white);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);
    pdf.text("BioSeq-Mini", MARGIN + 10, 11);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(205, 217, 224);
    pdf.text("SEQUENCE ANALYSIS REPORT", pageWidth - MARGIN, 11, { align: "right" });
    pdf.setDrawColor(...COLORS.mint);
    pdf.setLineWidth(0.8);
    pdf.line(0, 24, pageWidth, 24);
  }

  function addPage() {
    pdf.addPage();
    drawHeader();
    cursorY = 32;
  }

  function ensureSpace(height: number) {
    if (cursorY + height > pageHeight - FOOTER_SPACE) addPage();
  }

  function addParagraph(
    text: string,
    fontSize = 8,
    color: PdfColor = COLORS.ink,
    fontStyle: "normal" | "bold" = "normal",
  ) {
    pdf.setFont("helvetica", fontStyle);
    pdf.setFontSize(fontSize);
    pdf.setTextColor(...color);
    const lines = pdf.splitTextToSize(text, contentWidth) as string[];
    const lineHeight = fontSize * 0.46;
    let offset = 0;

    while (offset < lines.length) {
      ensureSpace(lineHeight);
      const availableLines = Math.max(
        1,
        Math.floor((pageHeight - FOOTER_SPACE - cursorY) / lineHeight),
      );
      const visibleLines = lines.slice(offset, offset + availableLines);
      pdf.text(visibleLines, MARGIN, cursorY);
      cursorY += visibleLines.length * lineHeight;
      offset += visibleLines.length;
      if (offset < lines.length) addPage();
    }
    cursorY += 1.5;
  }

  function addSection(title: string, description?: string) {
    ensureSpace(12);
    sectionIndex += 1;
    pdf.setFont("courier", "bold");
    pdf.setFontSize(7);
    pdf.setTextColor(...COLORS.mint);
    pdf.text(String(sectionIndex).padStart(2, "0"), MARGIN, cursorY);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(...COLORS.ink);
    pdf.text(title, MARGIN + 9, cursorY);
    cursorY += 6;
    if (description) addParagraph(description, 8, COLORS.muted);
  }

  function addReportIntro() {
    ensureSpace(35);
    pdf.setFont("courier", "bold");
    pdf.setFontSize(7);
    pdf.setTextColor(...COLORS.mint);
    pdf.text("GENOMIC SEQUENCE REPORT", MARGIN, cursorY);
    cursorY += 9;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(19);
    pdf.setTextColor(...COLORS.ink);
    pdf.text(`Detailed ${result.input_type} analysis`, MARGIN, cursorY);
    cursorY += 7;
    if (result.sequence_id) {
      addParagraph(`Sequence ID: ${result.sequence_id}`, 8, COLORS.ink, "bold");
      if (result.sequence_description) {
        addParagraph(`Description: ${result.sequence_description}`, 8, COLORS.muted);
      }
    }
    addParagraph(
      `${result.length.toLocaleString()} nucleotides analyzed using the standard genetic code.`,
      8,
      COLORS.muted,
    );
    addParagraph(`Generated ${generatedAt}`, 7, COLORS.muted);
    cursorY += 2;
  }

  function addSummaryCards() {
    ensureSpace(29);
    const gap = 3;
    const cardWidth = (contentWidth - gap * 3) / 4;
    const cardHeight = 22;
    const cards = [
      ["SEQUENCE", `${result.length.toLocaleString()} nt`],
      ["GC CONTENT", `${result.gc_content.toFixed(2)}%`],
      ["AT CONTENT", `${result.at_content.toFixed(2)}%`],
      ["GC SKEW", `${result.gc_skew.toFixed(2)}%`],
    ];

    cards.forEach(([label, value], index) => {
      const x = MARGIN + index * (cardWidth + gap);
      pdf.setFillColor(...COLORS.stripe);
      pdf.setDrawColor(...COLORS.border);
      pdf.setLineWidth(0.2);
      pdf.roundedRect(x, cursorY, cardWidth, cardHeight, 1.5, 1.5, "FD");
      pdf.setFont("courier", "bold");
      pdf.setFontSize(6);
      pdf.setTextColor(...COLORS.muted);
      pdf.text(label!, x + 3, cursorY + 6);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10);
      pdf.setTextColor(...COLORS.ink);
      pdf.text(value!, x + 3, cursorY + 15);
    });
    cursorY += cardHeight + 8;
  }

  function addTable(headers: string[], rows: (string | number)[][]) {
    ensureSpace(14);
    autoTable(pdf, {
      startY: cursorY,
      head: [headers],
      body: rows,
      theme: "striped",
      margin: { top: 31, right: MARGIN, bottom: FOOTER_SPACE, left: MARGIN },
      styles: {
        font: "helvetica",
        fontSize: 7.5,
        cellPadding: 2,
        lineColor: COLORS.border,
        lineWidth: 0.1,
        textColor: COLORS.ink,
        overflow: "linebreak",
      },
      headStyles: {
        fillColor: COLORS.navy,
        textColor: COLORS.white,
        fontStyle: "bold",
      },
      alternateRowStyles: { fillColor: COLORS.stripe },
      didDrawPage: drawHeader,
    });
    cursorY = (pdf.lastAutoTable?.finalY ?? cursorY) + 6;
  }

  function addSequenceBlock(title: string, sequence: string) {
    ensureSpace(10);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(...COLORS.ink);
    pdf.text(title, MARGIN, cursorY);
    cursorY += 4;
    const lines = sequence.match(/.{1,70}/g) ?? [""];
    for (const line of lines) {
      ensureSpace(4);
      pdf.setFont("courier", "normal");
      pdf.setFontSize(7);
      pdf.setTextColor(...COLORS.muted);
      pdf.text(line, MARGIN, cursorY);
      cursorY += 3.5;
    }
    cursorY += 3;
  }

  function addCompositionBars() {
    ensureSpace(29);
    const labelWidth = 12;
    const barWidth = contentWidth - 37;
    const barHeight = 3.5;
    const bases = ["A", "T", "G", "C"] as const;

    for (const base of bases) {
      pdf.setFont("courier", "bold");
      pdf.setFontSize(8);
      pdf.setTextColor(...COLORS.ink);
      pdf.text(base === "T" && isRNA ? "U" : base, MARGIN, cursorY + 2.8);
      pdf.setFillColor(...COLORS.stripe);
      pdf.roundedRect(MARGIN + labelWidth, cursorY, barWidth, barHeight, 1, 1, "F");
      pdf.setFillColor(...(BASE_COLORS[base] ?? COLORS.mint));
      const percentage = result.percentages[base];
      if (percentage > 0) {
        pdf.roundedRect(
          MARGIN + labelWidth,
          cursorY,
          Math.max(0.5, (barWidth * percentage) / 100),
          barHeight,
          1,
          1,
          "F",
        );
      }
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7);
      pdf.setTextColor(...COLORS.muted);
      pdf.text(`${percentage.toFixed(2)}%`, pageWidth - MARGIN, cursorY + 2.8, { align: "right" });
      cursorY += 6;
    }
    cursorY += 2;
  }

  function addGcPlot() {
    if (result.gc_windows.length === 0) return;
    ensureSpace(42);
    const plotX = MARGIN + 12;
    const plotY = cursorY + 2;
    const plotWidth = contentWidth - 14;
    const plotHeight = 29;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(6.5);
    pdf.setTextColor(...COLORS.muted);
    for (const percent of [100, 50, 0]) {
      const y = plotY + ((100 - percent) / 100) * plotHeight;
      pdf.setDrawColor(...COLORS.border);
      pdf.setLineWidth(0.15);
      pdf.line(plotX, y, plotX + plotWidth, y);
      pdf.text(`${percent}%`, MARGIN, y + 1);
    }

    pdf.setDrawColor(...COLORS.mint);
    pdf.setLineWidth(0.7);
    const windows = result.gc_windows;
    if (windows.length === 1) {
      const pointY = plotY + ((100 - windows[0]!.gc_content) / 100) * plotHeight;
      pdf.setFillColor(...COLORS.mint);
      pdf.circle(plotX, pointY, 1, "F");
    }
    for (let index = 1; index < windows.length; index += 1) {
      const previous = windows[index - 1]!;
      const current = windows[index]!;
      const x1 = plotX + ((index - 1) / Math.max(1, windows.length - 1)) * plotWidth;
      const x2 = plotX + (index / Math.max(1, windows.length - 1)) * plotWidth;
      const y1 = plotY + ((100 - previous.gc_content) / 100) * plotHeight;
      const y2 = plotY + ((100 - current.gc_content) / 100) * plotHeight;
      pdf.line(x1, y1, x2, y2);
    }
    cursorY = plotY + plotHeight + 8;
  }

  drawHeader();
  addReportIntro();
  addSummaryCards();

  addSection("Nucleotide composition", "Counts and proportions of each base.");
  addTable(
    ["Base", "Name", "Count", "Percent"],
    (["A", "T", "G", "C"] as const).map((base) => [
      base === "T" && isRNA ? "U" : base,
      base === "T" && isRNA
        ? "Uracil"
        : { A: "Adenine", T: "Thymine", G: "Guanine", C: "Cytosine" }[base],
      result.counts[base],
      `${result.percentages[base].toFixed(2)}%`,
    ]),
  );
  addCompositionBars();

  addSection(
    "GC content by sequence window",
    `Window size: ${Math.min(50, result.length)} nt. The line plot shows local GC percentage.`,
  );
  addGcPlot();
  addTable(
    ["Window start (nt)", "Window end (nt)", "GC content"],
    result.gc_windows.map((window) => [
      window.start,
      window.end,
      `${window.gc_content.toFixed(2)}%`,
    ]),
  );

  addSection("Sequence statistics", "Additional composition and motif counts.");
  addTable(
    ["Measure", "Result"],
    [
      [
        `A + ${isRNA ? "U" : "T"} bases`,
        `${result.counts.A + result.counts.T} (${result.at_content.toFixed(2)}%)`,
      ],
      ["G + C bases", `${result.counts.G + result.counts.C} (${result.gc_content.toFixed(2)}%)`],
      ["GC skew", `${result.gc_skew.toFixed(2)}%`],
      ["AT skew", `${result.at_skew.toFixed(2)}%`],
      ["CpG sites", result.dinucleotide_counts["CG"] ?? 0],
      ["Ambiguous bases", "0"],
    ],
  );

  addSection("Dinucleotide frequencies", "Counts and fraction of all adjacent base pairs.");
  addTable(
    ["Pair", "Count", "Fraction"],
    Object.entries(result.dinucleotide_counts)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([pair, count]) => [
        displayBases(pair),
        count,
        result.length > 1 ? `${((count / (result.length - 1)) * 100).toFixed(2)}%` : "-",
      ]),
  );

  addSection("Strand pairing and sequence products");
  addSequenceBlock(`Input sequence (${result.input_type}, 5' to 3')`, result.input_sequence);
  addSequenceBlock("Complementary strand", displayBases(result.complement));
  addSequenceBlock("Reverse complement (5' to 3')", displayBases(result.reverse_complement));
  addSequenceBlock(
    isRNA ? "DNA equivalent" : "Transcribed RNA",
    isRNA ? result.sequence : result.transcribed_rna,
  );

  addSection("Codon usage", "Counts for all 64 codons in forward frame +1.");
  const totalCodons = Object.values(result.codon_usage).reduce((sum, count) => sum + count, 0);
  addTable(
    ["Codon", "Count", "Percent of codons"],
    Object.entries(result.codon_usage)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([codon, count]) => [
        displayBases(codon),
        count,
        totalCodons > 0 ? `${((count / totalCodons) * 100).toFixed(2)}%` : "0.00%",
      ]),
  );

  addSection(
    "Six-frame translation",
    "Standard genetic code. Full translated peptides are included below.",
  );
  addTable(
    ["Frame", "Codons", "Start codons", "Stop codons"],
    Object.entries(result.reading_frames).map(([frame, readingFrame]) => [
      frame,
      readingFrame.codon_count,
      readingFrame.start_count,
      readingFrame.stop_count,
    ]),
  );
  for (const [frame, readingFrame] of Object.entries(result.reading_frames)) {
    addSequenceBlock(`Frame ${frame} protein sequence`, readingFrame.protein);
  }

  addSection("Forward-frame codon translation", "Every complete triplet in frame +1.");
  addTable(
    ["Position (nt)", "Codon", "Amino acid", "Name", "Annotation"],
    result.codons.map((codon) => [
      `${codon.position}-${codon.position + 2}`,
      displayBases(codon.codon),
      codon.amino_acid,
      codon.amino_acid_name,
      codon.is_start ? "Start" : codon.is_stop ? "Stop" : "-",
    ]),
  );

  const pageCount = pdf.getNumberOfPages();
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    pdf.setPage(pageNumber);
    pdf.setDrawColor(...COLORS.border);
    pdf.setLineWidth(0.2);
    pdf.line(MARGIN, pageHeight - 14, pageWidth - MARGIN, pageHeight - 14);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(...COLORS.muted);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(...COLORS.ink);
    pdf.text("BioSeq-Mini", MARGIN, pageHeight - 8);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(...COLORS.muted);
    pdf.text(`Generated ${generatedAt}`, MARGIN + 26, pageHeight - 8);
    pdf.text(`Page ${pageNumber} of ${pageCount}`, pageWidth - MARGIN, pageHeight - 8, {
      align: "right",
    });
  }

  pdf.setProperties({
    title: `BioSeq-Mini ${result.input_type} Analysis Report${result.sequence_id ? ` - ${result.sequence_id}` : ""}`,
    subject: `Detailed ${result.input_type} sequence analysis`,
    author: "BioSeq-Mini",
    creator: "BioSeq-Mini Sequence Analyzer",
  });

  const fileTimestamp = createdAt.toISOString().replace(/[:.]/g, "-");
  const sequenceLabel = result.sequence_id
    ? `_${result.sequence_id.replace(/[^a-zA-Z0-9_-]+/g, "_")}`
    : "";
  return {
    pdf,
    filename: `BioSeq-Mini_${result.input_type}${sequenceLabel}_Analysis_${fileTimestamp}.pdf`,
  };
}

export function downloadAnalysisPdf(result: AnalysisResult) {
  const { pdf, filename } = createAnalysisPdf(result);
  const objectUrl = URL.createObjectURL(pdf.output("blob"));
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}
