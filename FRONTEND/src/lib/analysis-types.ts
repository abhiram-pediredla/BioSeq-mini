export type Nucleotide = "A" | "T" | "G" | "C";

export type ReadingFrame = {
  protein: string;
  codon_count: number;
  start_count: number;
  stop_count: number;
};

export type Codon = {
  position: number;
  codon: string;
  amino_acid: string;
  amino_acid_name: string;
  is_start: boolean;
  is_stop: boolean;
};

export type GcWindow = { start: number; end: number; gc_content: number };

export type AnalysisResult = {
  sequence: string;
  length: number;
  gc_content: number;
  at_content: number;
  gc_skew: number;
  at_skew: number;
  counts: Record<Nucleotide, number>;
  percentages: Record<Nucleotide, number>;
  complement: string;
  reverse_complement: string;
  transcribed_rna: string;
  dinucleotide_counts: Record<string, number>;
  gc_windows: GcWindow[];
  codons: Codon[];
  codon_usage: Record<string, number>;
  reading_frames: Record<string, ReadingFrame>;
  input_type: "DNA" | "RNA";
  input_sequence: string;
  sequence_id?: string;
  sequence_description?: string;
};

export type FastaSequenceAnalysis = {
  id: string;
  description: string;
  header: string;
  analysis: AnalysisResult;
};

export type FastaAnalysisResponse = {
  filename: string;
  sequence_count: number;
  total_nucleotides: number;
  sequences: FastaSequenceAnalysis[];
};
