import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { FastaSequenceAnalysis } from "@/lib/analysis-types";

type PdfColor = [number, number, number];

const COLORS = {
  navy: [22, 32, 46] as PdfColor,
  ink: [35, 47, 60] as PdfColor,
  muted: [102, 117, 132] as PdfColor,
  border: [218, 226, 231] as PdfColor,
  stripe: [244, 248, 249] as PdfColor,
  mint: [48, 190, 160] as PdfColor,
  white: [255, 255, 255] as PdfColor,
} as const;
const MARGIN = 16;
const FOOTER_SPACE = 17;

function safeFilename(value: string) {
  return value
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function quoteCsv(value: string | number) {
  const rawText = String(value);
  const text =
    typeof value === "string" && /^[=+\-@]/.test(value.trimStart()) ? `'${rawText}` : rawText;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function serializeFastaAnalysisCsv(records: FastaSequenceAnalysis[]) {
  const headers = [
    "sequence_id",
    "description",
    "type",
    "input_sequence",
    "length",
    "A_count",
    "T_count",
    "G_count",
    "C_count",
    "A_percent",
    "T_percent",
    "G_percent",
    "C_percent",
    "GC_content",
    "AT_content",
    "GC_skew",
    "AT_skew",
    "complement",
    "reverse_complement",
    "transcribed_RNA",
    "GC_windows",
    "forward_frame_codons",
    "dinucleotide_counts",
    "codon_usage",
    "six_frame_translation",
  ];
  const rows = records.map(({ id, description, analysis }) => [
    id,
    description,
    analysis.input_type,
    analysis.input_sequence,
    analysis.length,
    analysis.counts.A,
    analysis.counts.T,
    analysis.counts.G,
    analysis.counts.C,
    analysis.percentages.A,
    analysis.percentages.T,
    analysis.percentages.G,
    analysis.percentages.C,
    analysis.gc_content,
    analysis.at_content,
    analysis.gc_skew,
    analysis.at_skew,
    analysis.complement,
    analysis.reverse_complement,
    analysis.transcribed_rna,
    JSON.stringify(analysis.gc_windows),
    JSON.stringify(analysis.codons),
    JSON.stringify(analysis.dinucleotide_counts),
    JSON.stringify(analysis.codon_usage),
    JSON.stringify(analysis.reading_frames),
  ]);
  return [headers, ...rows].map((row) => row.map(quoteCsv).join(",")).join("\r\n");
}

export function downloadFastaAnalysisCsv(records: FastaSequenceAnalysis[], sourceFilename: string) {
  if (records.length === 0) throw new Error("There are no FASTA records to export.");
  const blob = new Blob([`\uFEFF${serializeFastaAnalysisCsv(records)}`], {
    type: "text/csv;charset=utf-8",
  });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = `BioSeq-Mini_${safeFilename(sourceFilename) || "FASTA"}_analysis.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}

export function createFastaAnalysisPdf(
  records: FastaSequenceAnalysis[],
  sourceFilename: string,
  createdAt = new Date(),
) {
  if (records.length === 0) throw new Error("There are no FASTA records to export.");
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const contentWidth = pageWidth - MARGIN * 2;
  const generatedAt = new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  }).format(createdAt);
  let cursorY = 34;

  function drawHeader() {
    pdf.setFillColor(...COLORS.navy);
    pdf.rect(0, 0, pageWidth, 24, "F");
    pdf.setTextColor(...COLORS.white);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);
    pdf.text("BioSeq-Mini", MARGIN, 11);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(205, 217, 224);
    pdf.text("COMBINED FASTA ANALYSIS", pageWidth - MARGIN, 11, { align: "right" });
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

  function addText(text: string, fontSize = 8, bold = false, color: PdfColor = COLORS.ink) {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(fontSize);
    pdf.setTextColor(...color);
    const lines = pdf.splitTextToSize(text, contentWidth) as string[];
    const lineHeight = fontSize * 0.46;
    for (const line of lines) {
      ensureSpace(lineHeight);
      pdf.text(line, MARGIN, cursorY);
      cursorY += lineHeight;
    }
    cursorY += 1.5;
  }

  function addSection(title: string) {
    ensureSpace(9);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(...COLORS.mint);
    pdf.text(title, MARGIN, cursorY);
    cursorY += 6;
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
        fontSize: 7,
        cellPadding: 1.8,
        lineColor: COLORS.border,
        lineWidth: 0.1,
        textColor: COLORS.ink,
        overflow: "linebreak",
      },
      headStyles: { fillColor: COLORS.navy, textColor: COLORS.white, fontStyle: "bold" },
      alternateRowStyles: { fillColor: COLORS.stripe },
      didDrawPage: drawHeader,
    });
    cursorY = (pdf.lastAutoTable?.finalY ?? cursorY) + 5;
  }

  function addSequence(title: string, sequence: string, isRNA: boolean) {
    addText(title, 8, true);
    const displayed = isRNA ? sequence.replace(/T/g, "U") : sequence;
    for (let offset = 0; offset < displayed.length; offset += 70) {
      ensureSpace(4);
      pdf.setFont("courier", "normal");
      pdf.setFontSize(7);
      pdf.setTextColor(...COLORS.muted);
      pdf.text(displayed.slice(offset, offset + 70), MARGIN, cursorY);
      cursorY += 3.5;
    }
    if (displayed.length === 0) addText("No complete sequence", 7, false, COLORS.muted);
    cursorY += 3;
  }

  drawHeader();
  addText("Combined FASTA analysis report", 17, true);
  addText(
    `${sourceFilename} · ${records.length.toLocaleString()} records · ${records
      .reduce((total, record) => total + record.analysis.length, 0)
      .toLocaleString()} total nucleotides`,
    8,
    false,
    COLORS.muted,
  );
  addText(`Generated ${generatedAt}`, 7, false, COLORS.muted);
  addTable(
    ["Sequence ID", "Type", "Length (nt)", "GC content", "AT content", "GC skew"],
    records.map(({ id, analysis }) => [
      id,
      analysis.input_type,
      analysis.length,
      `${analysis.gc_content.toFixed(2)}%`,
      `${analysis.at_content.toFixed(2)}%`,
      `${analysis.gc_skew.toFixed(2)}%`,
    ]),
  );

  records.forEach(({ id, description, analysis }, index) => {
    if (index > 0) addPage();
    addSection(`Sequence ${index + 1} of ${records.length}: ${id}`);
    if (description) addText(description, 8, false, COLORS.muted);
    addTable(
      ["Measure", "Result"],
      [
        ["Type", analysis.input_type],
        ["Length", `${analysis.length.toLocaleString()} nt`],
        ["GC content", `${analysis.gc_content.toFixed(2)}%`],
        ["AT content", `${analysis.at_content.toFixed(2)}%`],
        ["GC skew", `${analysis.gc_skew.toFixed(2)}%`],
        ["AT skew", `${analysis.at_skew.toFixed(2)}%`],
      ],
    );
    addSection("Nucleotide composition");
    addTable(
      ["Base", "Count", "Percent"],
      (["A", "T", "G", "C"] as const).map((base) => [
        base === "T" && analysis.input_type === "RNA" ? "U" : base,
        analysis.counts[base],
        `${analysis.percentages[base].toFixed(2)}%`,
      ]),
    );
    addSequence("Input sequence", analysis.input_sequence, analysis.input_type === "RNA");
    addSequence("Complement", analysis.complement, analysis.input_type === "RNA");
    addSequence("Reverse complement", analysis.reverse_complement, analysis.input_type === "RNA");
    addSequence(
      analysis.input_type === "RNA" ? "DNA equivalent" : "Transcribed RNA",
      analysis.input_type === "RNA" ? analysis.sequence : analysis.transcribed_rna,
      analysis.input_type === "RNA",
    );
    addSection("GC content by sequence window");
    addTable(
      ["Window start (nt)", "Window end (nt)", "GC content"],
      analysis.gc_windows.map((window) => [
        window.start,
        window.end,
        `${window.gc_content.toFixed(2)}%`,
      ]),
    );
    addSection("Dinucleotide frequencies");
    addTable(
      ["Pair", "Count"],
      Object.entries(analysis.dinucleotide_counts)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([pair, count]) => [
          pair.replace(/T/g, analysis.input_type === "RNA" ? "U" : "T"),
          count,
        ]),
    );
    addSection("Codon usage");
    addTable(
      ["Codon", "Count"],
      Object.entries(analysis.codon_usage)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([codon, count]) => [
          codon.replace(/T/g, analysis.input_type === "RNA" ? "U" : "T"),
          count,
        ]),
    );
    addSection("Six-frame translation");
    addTable(
      ["Frame", "Codons", "Start", "Stop"],
      Object.entries(analysis.reading_frames).map(([frame, readingFrame]) => [
        frame,
        readingFrame.codon_count,
        readingFrame.start_count,
        readingFrame.stop_count,
      ]),
    );
    addSection("Forward-frame codon translation");
    addTable(
      ["Position (nt)", "Codon", "Amino acid", "Name", "Annotation"],
      analysis.codons.map((codon) => [
        `${codon.position}-${codon.position + 2}`,
        codon.codon.replace(/T/g, analysis.input_type === "RNA" ? "U" : "T"),
        codon.amino_acid,
        codon.amino_acid_name,
        codon.is_start ? "Start" : codon.is_stop ? "Stop" : "-",
      ]),
    );
    for (const [frame, readingFrame] of Object.entries(analysis.reading_frames)) {
      addSequence(`Frame ${frame} protein`, readingFrame.protein, false);
    }
  });

  const pageCount = pdf.getNumberOfPages();
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    pdf.setPage(pageNumber);
    pdf.setDrawColor(...COLORS.border);
    pdf.setLineWidth(0.2);
    pdf.line(MARGIN, pageHeight - 14, pageWidth - MARGIN, pageHeight - 14);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(...COLORS.muted);
    pdf.text(`Generated ${generatedAt}`, MARGIN, pageHeight - 8);
    pdf.text(`Page ${pageNumber} of ${pageCount}`, pageWidth - MARGIN, pageHeight - 8, {
      align: "right",
    });
  }

  const timestamp = createdAt.toISOString().replace(/[:.]/g, "-");
  const filename = safeFilename(sourceFilename) || "FASTA";
  pdf.setProperties({
    title: `BioSeq-Mini Combined FASTA Analysis - ${sourceFilename}`,
    subject: `${records.length} FASTA sequence analyses`,
    author: "BioSeq-Mini",
  });
  return { pdf, filename: `BioSeq-Mini_${filename}_Combined_Analysis_${timestamp}.pdf` };
}

export function downloadFastaAnalysisPdf(records: FastaSequenceAnalysis[], sourceFilename: string) {
  const { pdf, filename } = createFastaAnalysisPdf(records, sourceFilename);
  const objectUrl = URL.createObjectURL(pdf.output("blob"));
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}
