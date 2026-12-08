export const LEARNING_CATEGORIES = [
  "Molecular Biology",
  "Genetics",
  "Biotechnology",
  "Bioinformatics",
] as const;

export type LearningCategory = (typeof LEARNING_CATEGORIES)[number];
export type LearningDiagram =
  | "dna"
  | "expression"
  | "inheritance"
  | "mutation"
  | "pcr"
  | "cloning"
  | "crispr"
  | "alignment"
  | "sequencing";
export type QuizQuestion = {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
};
export type LearningTopic = {
  id: string;
  title: string;
  category: LearningCategory;
  level: "Foundation" | "Intermediate";
  minutes: number;
  summary: string;
  objective: string;
  diagram: LearningDiagram;
  sections: { heading: string; body: string }[];
  example: { heading: string; body: string };
  keyPoints: string[];
  quiz: QuizQuestion[];
};
export type ExamQuestion = {
  id: string;
  category: LearningCategory;
  marks: 2 | 5 | 6;
  question: string;
  answer: string[];
};
export type VivaQuestion = {
  id: string;
  category: LearningCategory;
  question: string;
  modelAnswer: string;
  concepts: { label: string; acceptedTerms: string[] }[];
};

export const LEARNING_TOPICS: LearningTopic[] = [
  {
    id: "dna-structure",
    title: "DNA Structure and Replication",
    category: "Molecular Biology",
    level: "Foundation",
    minutes: 12,
    summary:
      "Explore DNA's antiparallel strands, complementary bases, and semi-conservative copying.",
    objective: "Explain how DNA structure supports accurate replication.",
    diagram: "dna",
    sections: [
      {
        heading: "The molecular architecture",
        body: "DNA is a polymer of nucleotides. Each nucleotide contains deoxyribose, a phosphate group, and one nitrogenous base. The sugar-phosphate backbone is outside the helix, while the bases face inward. The two strands run in opposite directions: one 5′→3′ and the other 3′→5′.",
      },
      {
        heading: "Complementarity creates a template",
        body: "Adenine pairs with thymine through two hydrogen bonds; guanine pairs with cytosine through three. When strands separate, each original strand can guide synthesis of a complementary strand. This is the basis of semi-conservative replication: every daughter DNA molecule contains one parental strand and one newly synthesized strand.",
      },
      {
        heading: "How a replication fork works",
        body: "Helicase unwinds the duplex and single-strand binding proteins stabilize exposed DNA. Primase makes short RNA primers. DNA polymerases extend from primers only in the 5′→3′ direction, so the leading strand is synthesized continuously while the lagging strand is made as Okazaki fragments. DNA ligase joins those fragments.",
      },
    ],
    example: {
      heading: "Worked example: complement a strand",
      body: "For a strand written 5′-ATGC-3′, the complementary strand is 3′-TACG-5′. If a sequence must be reported in the conventional 5′→3′ direction, reverse that complement to write 5′-GCAT-3′.",
    },
    keyPoints: [
      "DNA strands are antiparallel and held together by specific base pairing.",
      "A–T has two hydrogen bonds; G–C has three.",
      "DNA polymerase extends a primer in the 5′→3′ direction.",
      "Replication is semi-conservative; ligase seals the lagging-strand fragments.",
    ],
    quiz: [
      {
        question: "Which base pairs with guanine in double-stranded DNA?",
        options: ["Adenine", "Cytosine", "Thymine", "Uracil"],
        answer: 1,
        explanation:
          "Guanine pairs with cytosine. The G–C pair is stabilized by three hydrogen bonds.",
      },
      {
        question: "What does semi-conservative replication mean?",
        options: [
          "Each daughter molecule contains two newly made strands",
          "Each daughter molecule contains one parental and one new strand",
          "Only half of the genome is copied",
          "The parental strands remain permanently paired",
        ],
        answer: 1,
        explanation:
          "Each replicated DNA duplex retains one original strand and includes one newly synthesized strand.",
      },
      {
        question: "Which enzyme joins Okazaki fragments?",
        options: ["Helicase", "Primase", "DNA ligase", "RNA polymerase"],
        answer: 2,
        explanation:
          "DNA ligase seals breaks in the sugar-phosphate backbone between adjacent fragments.",
      },
    ],
  },
  {
    id: "gene-expression",
    title: "Gene Expression: From DNA to Protein",
    category: "Molecular Biology",
    level: "Foundation",
    minutes: 14,
    summary: "Follow transcription, RNA processing, and translation from a gene to a polypeptide.",
    objective: "Trace information flow and distinguish coding DNA, template DNA, and mRNA.",
    diagram: "expression",
    sections: [
      {
        heading: "Transcription makes RNA",
        body: "RNA polymerase binds regulatory DNA near a gene and reads the template strand 3′→5′ while synthesizing RNA 5′→3′. The RNA is complementary to the template and has nearly the same sequence as the coding strand, with uracil (U) replacing thymine (T).",
      },
      {
        heading: "Eukaryotic RNA processing",
        body: "A eukaryotic primary transcript is processed before translation. A 5′ cap and a 3′ poly-A tail help protect and export the RNA; spliceosomes remove introns and join exons. Alternative splicing can produce different mature transcripts from one gene.",
      },
      {
        heading: "Translation reads codons",
        body: "A ribosome reads mRNA in non-overlapping groups of three bases called codons. Transfer RNAs pair their anticodons with mRNA codons and deliver amino acids. AUG commonly serves as the start codon; UAA, UAG, and UGA are stop codons.",
      },
    ],
    example: {
      heading: "Worked example: coding sequence to peptide",
      body: "Coding DNA 5′-ATG GAA TAA-3′ corresponds to mRNA 5′-AUG GAA UAA-3′. The ribosome reads AUG (methionine), then GAA (glutamate), and stops at UAA.",
    },
    keyPoints: [
      "RNA polymerase synthesizes RNA in the 5′→3′ direction.",
      "The coding DNA strand matches the RNA sequence except T is replaced by U.",
      "Eukaryotic pre-mRNA is capped, polyadenylated, and spliced.",
      "Codons are read in triplets; stop codons do not encode amino acids.",
    ],
    quiz: [
      {
        question: "Which strand is read by RNA polymerase during transcription?",
        options: [
          "The template strand, 3′→5′",
          "The coding strand, 5′→3′",
          "The mRNA strand, 3′→5′",
          "Either DNA strand at random",
        ],
        answer: 0,
        explanation:
          "RNA polymerase reads the DNA template 3′→5′ so that it can synthesize RNA 5′→3′.",
      },
      {
        question: "What is the usual role of a stop codon?",
        options: [
          "It recruits the first tRNA",
          "It terminates translation",
          "It removes an intron",
          "It starts DNA replication",
        ],
        answer: 1,
        explanation: "A stop codon recruits release factors and signals the end of translation.",
      },
      {
        question: "Which change distinguishes mRNA from its DNA coding strand?",
        options: [
          "U replaces T",
          "A replaces G",
          "Ribose replaces phosphate",
          "Codons are read 3′→5′",
        ],
        answer: 0,
        explanation:
          "RNA uses uracil instead of thymine; its sequence otherwise corresponds to the coding strand.",
      },
    ],
  },
  {
    id: "mendelian-inheritance",
    title: "Mendelian Inheritance and Crosses",
    category: "Genetics",
    level: "Foundation",
    minutes: 11,
    summary: "Use alleles, genotypes, and simple crosses to predict inheritance patterns.",
    objective: "Construct a monohybrid cross and interpret genotype and phenotype ratios.",
    diagram: "inheritance",
    sections: [
      {
        heading: "Genes, alleles, and traits",
        body: "A gene is a DNA region associated with a functional product or trait; alleles are alternative versions at a locus. Genotype describes an individual's allele combination, while phenotype describes an observed characteristic shaped by genotype and, often, the environment.",
      },
      {
        heading: "Mendel's segregation principle",
        body: "For a diploid organism with two alleles at a locus, the alleles separate during meiosis so each gamete receives one. At fertilization, alleles from two gametes combine. Independent assortment applies to genes that assort independently, such as unlinked loci or loci far apart on the same chromosome.",
      },
      {
        heading: "Predicting a monohybrid cross",
        body: "A Punnett square lists possible gametes from each parent and combines them. With complete dominance and two heterozygous parents, Aa × Aa gives expected genotype proportions 1 AA : 2 Aa : 1 aa and phenotype proportions 3 dominant : 1 recessive.",
      },
    ],
    example: {
      heading: "Worked example: Aa × Aa",
      body: "Each parent produces A and a gametes in equal proportions. The four equally likely boxes are AA, Aa, Aa, and aa. Thus the expected probability of aa offspring is 1/4; this is a probability across many offspring, not a guarantee for a small family.",
    },
    keyPoints: [
      "Genotype is an allele combination; phenotype is an observed trait.",
      "Segregation separates alleles into gametes.",
      "Aa × Aa gives 1:2:1 genotype and, under complete dominance, 3:1 phenotype expectations.",
      "Punnett squares show probabilities, not certain outcomes for each child.",
    ],
    quiz: [
      {
        question: "What is the expected genotype ratio from Aa × Aa?",
        options: ["3:1", "1:2:1", "1:1", "9:3:3:1"],
        answer: 1,
        explanation:
          "The four combinations are AA, Aa, Aa, and aa, producing a 1:2:1 genotype ratio.",
      },
      {
        question: "What happens to the two alleles of a locus during gamete formation?",
        options: [
          "They always travel together",
          "They segregate so each gamete receives one",
          "They are both copied into every gamete",
          "They are converted into phenotypes",
        ],
        answer: 1,
        explanation:
          "The law of segregation describes the separation of allele pairs during gamete formation.",
      },
      {
        question: "Under complete dominance, which phenotype ratio is expected for Aa × Aa?",
        options: ["1:2:1", "2:1", "3:1", "1:1"],
        answer: 2,
        explanation:
          "Three genotypes (AA, Aa, Aa) show the dominant phenotype and one (aa) shows the recessive phenotype.",
      },
    ],
  },
  {
    id: "genetic-variation",
    title: "Genetic Variation and Mutations",
    category: "Genetics",
    level: "Intermediate",
    minutes: 13,
    summary: "Connect DNA variants to molecular effects, inheritance, and biological variation.",
    objective: "Classify common sequence changes and explain why their effects depend on context.",
    diagram: "mutation",
    sections: [
      {
        heading: "Sources of heritable variation",
        body: "Mutation creates new DNA variants. Recombination during meiosis, independent assortment, and random fertilization reshuffle existing alleles. A variant is inherited only when it is present in a lineage that contributes to offspring; somatic variants generally remain within the individual.",
      },
      {
        heading: "Common sequence-level changes",
        body: "A substitution replaces one base; an insertion adds bases; a deletion removes bases. In a protein-coding region, a substitution may be synonymous, missense, or nonsense. Insertions or deletions not divisible by three can shift the reading frame and alter downstream codons.",
      },
      {
        heading: "Effect depends on context",
        body: "A DNA change can have no measurable effect, alter gene expression, change a protein, or affect organismal phenotype. Consequences depend on location, molecular function, zygosity, genetic background, and environment. 'Mutation' describes a sequence change, not whether it is harmful or beneficial.",
      },
    ],
    example: {
      heading: "Worked example: a synonymous substitution",
      body: "In the coding strand, GAA and GAG both encode glutamate. A GAA→GAG substitution is therefore synonymous at the protein-sequence level, although synonymous changes can sometimes affect splicing, RNA stability, or translation.",
    },
    keyPoints: [
      "Substitutions, insertions, and deletions are distinct variant classes.",
      "A one-base insertion in a coding region usually shifts the reading frame.",
      "Germline variants can be inherited; most somatic variants are not passed to offspring.",
      "The word mutation does not by itself imply disease or benefit.",
    ],
    quiz: [
      {
        question: "What is a frameshift in a protein-coding sequence?",
        options: [
          "A substitution that preserves the encoded amino acid",
          "An insertion or deletion that changes downstream codon grouping",
          "A change that affects only a promoter",
          "A chromosome crossing-over event",
        ],
        answer: 1,
        explanation:
          "An insertion or deletion not divisible by three shifts the reading frame and changes downstream codons.",
      },
      {
        question: "Which statement about a synonymous substitution is most accurate?",
        options: [
          "It always causes disease",
          "It changes a codon but not the encoded amino acid",
          "It deletes one chromosome",
          "It always changes protein length",
        ],
        answer: 1,
        explanation:
          "Synonymous codons encode the same amino acid, though some synonymous variants can still affect RNA processing or expression.",
      },
      {
        question: "Which type of variant is most directly transmissible to offspring?",
        options: [
          "A variant in a germline cell",
          "A variant in a skin cell",
          "A temporary RNA edit",
          "A protein modification",
        ],
        answer: 0,
        explanation:
          "A variant in a germline lineage can be inherited; most somatic variants are not transmitted to offspring.",
      },
    ],
  },
  {
    id: "pcr",
    title: "PCR: Targeted DNA Amplification",
    category: "Biotechnology",
    level: "Foundation",
    minutes: 10,
    summary:
      "Understand the reagents and repeated temperature steps behind polymerase chain reaction.",
    objective: "Describe PCR components and explain denaturation, annealing, and extension.",
    diagram: "pcr",
    sections: [
      {
        heading: "What PCR amplifies",
        body: "Polymerase chain reaction selectively amplifies a DNA region defined by two primers. A reaction contains template DNA, forward and reverse primers, deoxynucleotide triphosphates, a thermostable DNA polymerase, magnesium ions, and buffer.",
      },
      {
        heading: "The three repeating stages",
        body: "During denaturation, heat separates the DNA strands. During annealing, cooling allows primers to bind complementary target sites. During extension, polymerase extends from each primer, synthesizing DNA 5′→3′. Exact temperatures and times depend on the enzyme, primers, and amplicon.",
      },
      {
        heading: "Interpreting amplification",
        body: "In an ideal reaction the target approximately doubles per cycle, but real reactions lose efficiency as reagents become limiting and products re-anneal. Conventional PCR is commonly assessed by a gel; real-time PCR follows fluorescence during amplification and can estimate starting target abundance with appropriate standards or controls.",
      },
    ],
    example: {
      heading: "Worked example: primer placement",
      body: "A forward and reverse primer are designed to bind opposite strands at the two ends of a target. Their 3′ ends point into the region to be copied; repeated cycles then enrich fragments bounded by those primer sites.",
    },
    keyPoints: [
      "Primers define the boundaries of the product.",
      "The stages are denaturation, primer annealing, and extension.",
      "Thermostable polymerase survives repeated heating.",
      "Controls and primer specificity are essential for interpretable results.",
    ],
    quiz: [
      {
        question: "Which PCR stage allows primers to bind their complementary sites?",
        options: ["Denaturation", "Annealing", "Extension", "Ligation"],
        answer: 1,
        explanation:
          "During annealing, the reaction cools so primers can hybridize to their target sequences.",
      },
      {
        question: "What primarily defines the ends of a PCR amplicon?",
        options: ["The two primers", "The buffer", "The gel wells", "The fluorescent dye"],
        answer: 0,
        explanation:
          "The primer-binding sites define the boundaries of the fragment that is amplified.",
      },
      {
        question: "Why is a thermostable DNA polymerase used in PCR?",
        options: [
          "It removes primers after every cycle",
          "It remains functional through repeated high-temperature steps",
          "It joins plasmids to genomic DNA",
          "It measures fluorescence",
        ],
        answer: 1,
        explanation:
          "A thermostable polymerase can withstand denaturation temperatures and extend primers in later cycles.",
      },
    ],
  },
  {
    id: "recombinant-dna",
    title: "Recombinant DNA and Plasmid Cloning",
    category: "Biotechnology",
    level: "Intermediate",
    minutes: 15,
    summary: "Follow how a DNA insert is assembled into a vector and identified in host cells.",
    objective: "Outline the major stages of a classical plasmid-cloning workflow.",
    diagram: "cloning",
    sections: [
      {
        heading: "Vectors carry DNA between systems",
        body: "A plasmid cloning vector commonly includes an origin of replication, a selectable marker, and a cloning region. Restriction endonucleases cut DNA at specific recognition sites; compatible ends can help join an insert to a vector. DNA ligase seals the DNA backbone.",
      },
      {
        heading: "From assembly to screening",
        body: "After assembly, recombinant plasmids are introduced into competent host cells by transformation. Selection enriches cells carrying a vector marker. Screening methods then distinguish likely recombinant clones from empty-vector colonies; selection alone does not prove that the correct insert is present.",
      },
      {
        heading: "Verification matters",
        body: "Candidate clones are checked by colony PCR, restriction analysis, or sequencing. Expression vectors add regulatory elements suited to a host. A cloning result should be verified for insert identity, orientation, and sequence before downstream experiments.",
      },
    ],
    example: {
      heading: "Worked example: identify an insert-positive colony",
      body: "A selectable marker first identifies cells that received a plasmid. Colony PCR with primers flanking the cloning site can then produce a larger band for an insert-positive clone. Sequencing confirms the insert and junctions.",
    },
    keyPoints: [
      "A plasmid vector needs an origin and usually a selectable marker.",
      "Restriction enzymes and ligase can be used to assemble insert and vector DNA.",
      "Selection finds vector-bearing cells; screening checks for the desired insert.",
      "Sequence verification catches mutations and incorrect junctions.",
    ],
    quiz: [
      {
        question: "What is the main purpose of a plasmid origin of replication?",
        options: [
          "To let the plasmid replicate in a compatible host",
          "To translate the insert into protein",
          "To digest the insert",
          "To fluorescently label DNA",
        ],
        answer: 0,
        explanation:
          "The origin is a DNA sequence that permits plasmid replication in a compatible host.",
      },
      {
        question: "Why is screening performed after selecting transformed cells?",
        options: [
          "Selection always proves insert orientation",
          "Selection identifies vector-bearing cells but not necessarily the correct recombinant",
          "Screening replaces the need for a vector",
          "Screening makes cells competent",
        ],
        answer: 1,
        explanation:
          "A selectable marker enriches for cells carrying a vector; screening is needed to find clones with the intended insert.",
      },
      {
        question: "Which method can confirm the exact sequence of a cloned insert?",
        options: [
          "Sequencing",
          "Antibiotic selection alone",
          "Cell counting",
          "A spectrophotometer reading",
        ],
        answer: 0,
        explanation:
          "Sequencing verifies the insert bases and can reveal mutations or incorrect junctions.",
      },
    ],
  },
  {
    id: "crispr",
    title: "CRISPR-Cas9 Genome Editing",
    category: "Biotechnology",
    level: "Intermediate",
    minutes: 13,
    summary: "Learn how a guide RNA directs Cas9 and how cellular repair shapes the final edit.",
    objective:
      "Explain target recognition, the PAM requirement, and the two common repair outcomes.",
    diagram: "crispr",
    sections: [
      {
        heading: "Target recognition",
        body: "In a common CRISPR-Cas9 system, a guide RNA contains a sequence complementary to a chosen DNA target. Cas9 scans for a compatible protospacer-adjacent motif (PAM), then guide-target pairing helps position the nuclease. The PAM sequence depends on the Cas9 variant.",
      },
      {
        heading: "A break is not the final edit",
        body: "Cas9 creates a DNA double-strand break near the target. Cells may repair it by non-homologous end joining (NHEJ), which can create small insertions or deletions, or by homology-directed repair (HDR) when a suitable donor template and cellular conditions support it.",
      },
      {
        heading: "Design and validation",
        body: "Guide choice, delivery, cell type, and DNA repair affect editing outcomes. Similar sequences can contribute to off-target cleavage, and a predicted guide score is not experimental proof. Edited material should be tested at the intended locus and assessed for relevant off-target or functional effects.",
      },
    ],
    example: {
      heading: "Worked example: disrupt a coding region",
      body: "A guide can be designed near an early coding exon. If repair by NHEJ creates a frameshift, the protein may be truncated, but the result is not guaranteed: in-frame indels or alternative transcripts can preserve some function. Sequence and functional assays are needed.",
    },
    keyPoints: [
      "Guide RNA directs target recognition; Cas9 activity also depends on a compatible PAM.",
      "NHEJ often creates indels; HDR can use a donor template.",
      "A double-strand break does not guarantee a precise or complete edit.",
      "Validate intended edits and consider off-target effects.",
    ],
    quiz: [
      {
        question: "What role does the guide RNA play in a CRISPR-Cas9 system?",
        options: [
          "It directs Cas9 toward a complementary target sequence",
          "It seals a DNA break",
          "It replicates the whole chromosome",
          "It supplies amino acids to a ribosome",
        ],
        answer: 0,
        explanation: "Guide-target base pairing helps direct Cas9 to the selected DNA region.",
      },
      {
        question:
          "Which repair pathway is commonly associated with small indels after Cas9 cleavage?",
        options: ["NHEJ", "Translation", "RNA splicing", "DNA denaturation"],
        answer: 0,
        explanation:
          "Non-homologous end joining can introduce small insertions or deletions at a break.",
      },
      {
        question: "Why should a predicted CRISPR guide be experimentally validated?",
        options: [
          "PAM sequences are never required",
          "Predictions do not prove editing efficiency or absence of off-target effects",
          "Cas9 always edits every cell identically",
          "HDR always occurs at the target",
        ],
        answer: 1,
        explanation:
          "Guide predictions are estimates; editing outcomes and potential off-target effects require experimental assessment.",
      },
    ],
  },
  {
    id: "sequence-alignment",
    title: "Sequence Alignment and BLAST",
    category: "Bioinformatics",
    level: "Intermediate",
    minutes: 12,
    summary:
      "Compare DNA or protein sequences and interpret alignment scores and database matches.",
    objective: "Distinguish local from global alignment and interpret a BLAST E-value cautiously.",
    diagram: "alignment",
    sections: [
      {
        heading: "Why align sequences?",
        body: "Alignment places sequences in correspondence so conserved regions, substitutions, and gaps can be examined. Global alignment aims to align sequences across their full lengths and is useful for similar, coextensive sequences. Local alignment finds high-scoring matching regions within sequences of different lengths or with only a shared domain.",
      },
      {
        heading: "Scoring matches and gaps",
        body: "An alignment method uses a scoring system for matches, mismatches, and gaps. DNA tools often use match/mismatch scores; protein alignments commonly use substitution matrices such as BLOSUM. Gap-opening and gap-extension penalties influence how insertions and deletions are represented.",
      },
      {
        heading: "Interpreting BLAST output",
        body: "BLAST uses heuristic methods to find high-scoring local similarities in a database. The E-value estimates how many hits with a score at least this good are expected by chance in a database of that size under the model. A lower E-value is generally stronger evidence of similarity, but biological interpretation also needs coverage, identity, database context, and sequence quality.",
      },
    ],
    example: {
      heading: "Worked example: interpret a short alignment",
      body: "For query 5′-ATGCA-3′ and subject 5′-ATGTA-3′, four of five positions match in this ungapped alignment. The mismatch is a candidate difference, not by itself proof of a mutation or a functional effect.",
    },
    keyPoints: [
      "Global alignment spans sequences; local alignment finds matching regions.",
      "Scores depend on match, mismatch, and gap rules.",
      "A BLAST E-value is an expected count of chance hits, not a probability that a hit is true.",
      "Consider query coverage, identity, database, and biological context together.",
    ],
    quiz: [
      {
        question: "Which alignment is designed to find a matching region inside longer sequences?",
        options: ["Local alignment", "Global alignment", "A Punnett square", "A restriction map"],
        answer: 0,
        explanation:
          "Local alignment identifies high-scoring subsequences without requiring the full sequences to align.",
      },
      {
        question: "What does a BLAST E-value estimate?",
        options: [
          "The probability that the query is biologically correct",
          "The expected number of chance hits with a score at least this good",
          "The percent identity of every aligned base",
          "The number of genes in the query",
        ],
        answer: 1,
        explanation:
          "The E-value estimates the expected count of chance matches of that score or better in the searched database.",
      },
      {
        question: "Why should alignment coverage be checked along with percent identity?",
        options: [
          "A short matching region can have high identity but cover little of the query",
          "Coverage determines the organism's chromosome number",
          "Coverage replaces sequence quality checks",
          "Percent identity is always misleading",
        ],
        answer: 0,
        explanation:
          "High identity over a tiny region may not support the same conclusion as a broad, well-supported alignment.",
      },
    ],
  },
  {
    id: "ngs-workflow",
    title: "Next-Generation Sequencing Workflow",
    category: "Bioinformatics",
    level: "Intermediate",
    minutes: 14,
    summary:
      "Trace sequencing reads from raw quality checks through alignment and variant interpretation.",
    objective: "Describe the major computational stages and the purpose of quality control.",
    diagram: "sequencing",
    sections: [
      {
        heading: "Reads and quality scores",
        body: "Sequencing instruments produce reads, often accompanied by per-base quality scores in FASTQ files. Quality control summarizes read quality, adapter content, length, and other issues. Trimming should be justified by the data and analysis goal rather than applied automatically.",
      },
      {
        heading: "From reads to variants",
        body: "For reference-based analysis, reads are aligned to a reference genome. A variant caller evaluates read evidence at positions to identify candidate single-nucleotide variants or indels. Filtering and sample-level checks help reduce artifacts before variants are interpreted.",
      },
      {
        heading: "Annotation and interpretation",
        body: "Variant annotation adds information such as gene, predicted consequence, and database records. Annotation is not a diagnosis: evidence quality, frequency, inheritance, phenotype, and clinical guidelines matter. Important findings require review and, where appropriate, independent validation.",
      },
    ],
    example: {
      heading: "Worked example: follow one candidate variant",
      body: "A candidate SNV is checked for read depth, base quality, strand balance, and mapping quality. After filtering, annotation identifies the affected region and possible consequence. The interpretation remains a hypothesis until evidence is reviewed in context.",
    },
    keyPoints: [
      "FASTQ contains reads and associated quality scores.",
      "Quality control precedes or informs read processing and alignment.",
      "Variant calling uses read evidence; filtering addresses likely artifacts.",
      "Annotation supplies context but does not by itself establish clinical significance.",
    ],
    quiz: [
      {
        question: "What information is stored in a FASTQ file?",
        options: [
          "Sequence reads and per-base quality scores",
          "Only protein structures",
          "A list of known phenotypes only",
          "Plasmid maps without sequence",
        ],
        answer: 0,
        explanation:
          "FASTQ records a read sequence and a quality string encoding per-base confidence.",
      },
      {
        question: "What is the purpose of read alignment in a reference-based workflow?",
        options: [
          "Place reads relative to a reference genome",
          "Translate every read into a protein",
          "Create a PCR primer",
          "Remove all biological variation",
        ],
        answer: 0,
        explanation:
          "Alignment maps reads to likely reference positions so evidence can be summarized and variants assessed.",
      },
      {
        question: "Does annotation alone prove that a variant causes a disease?",
        options: [
          "Yes, every annotated variant is causal",
          "No; interpretation requires evidence and biological context",
          "Yes, if the variant is rare",
          "No, because annotation is never useful",
        ],
        answer: 1,
        explanation:
          "Annotation helps describe a variant, but causal interpretation requires evidence, context, and appropriate review.",
      },
    ],
  },
];

export const EXAM_QUESTIONS: ExamQuestion[] = [
  {
    id: "mol-2",
    category: "Molecular Biology",
    marks: 2,
    question:
      "State the meaning of antiparallel DNA strands and name the complementary base pairs.",
    answer: [
      "The two DNA strands run in opposite directions: one 5′→3′ and the other 3′→5′.",
      "A pairs with T, and G pairs with C.",
    ],
  },
  {
    id: "mol-5",
    category: "Molecular Biology",
    marks: 5,
    question: "Outline the major events and enzymes at a DNA replication fork.",
    answer: [
      "Helicase separates the parental strands; single-strand binding proteins stabilize them.",
      "Primase synthesizes RNA primers that provide a 3′ end for DNA polymerase.",
      "DNA polymerase extends new DNA in the 5′→3′ direction.",
      "The leading strand is synthesized continuously toward the fork; the lagging strand is synthesized as Okazaki fragments.",
      "Primer removal and replacement plus DNA ligase activity complete the lagging strand.",
    ],
  },
  {
    id: "mol-6",
    category: "Molecular Biology",
    marks: 6,
    question:
      "Explain eukaryotic gene expression from transcription to production of a polypeptide.",
    answer: [
      "Transcription factors and RNA polymerase assemble at regulatory DNA and initiate RNA synthesis from the template strand.",
      "RNA polymerase synthesizes a primary transcript in the 5′→3′ direction.",
      "A 5′ cap and 3′ poly-A tail are added to many eukaryotic mRNAs.",
      "Spliceosomes remove introns and join exons; alternative splicing can produce different transcripts.",
      "Mature mRNA is exported and read by ribosomes in codons.",
      "tRNAs deliver amino acids; translation starts at an initiation codon and ends when a stop codon is recognized.",
    ],
  },
  {
    id: "gen-2",
    category: "Genetics",
    marks: 2,
    question: "Differentiate genotype from phenotype.",
    answer: [
      "Genotype is an organism's allele combination at one or more loci.",
      "Phenotype is an observable or measurable characteristic arising from genotype and environmental influences.",
    ],
  },
  {
    id: "gen-5",
    category: "Genetics",
    marks: 5,
    question:
      "Use a monohybrid cross to explain the expected results of Aa × Aa under complete dominance.",
    answer: [
      "Each heterozygous parent produces A and a gametes in equal expected proportions.",
      "The four combinations are AA, Aa, Aa, and aa.",
      "The expected genotype ratio is 1 AA : 2 Aa : 1 aa.",
      "With complete dominance, AA and Aa show the dominant phenotype.",
      "The expected phenotype ratio is 3 dominant : 1 recessive; these are probabilities, not guarantees in a small sample.",
    ],
  },
  {
    id: "gen-6",
    category: "Genetics",
    marks: 6,
    question: "Describe how meiosis contributes to genetic variation.",
    answer: [
      "Homologous chromosomes pair during prophase I.",
      "Crossing over exchanges DNA between non-sister chromatids and creates recombinant chromatids.",
      "Homologous chromosome pairs align independently at metaphase I.",
      "Independent assortment produces different maternal and paternal chromosome combinations in gametes.",
      "Meiosis reduces chromosome number so fertilization can restore diploidy.",
      "Random fertilization combines genetically distinct gametes and increases variation among offspring.",
    ],
  },
  {
    id: "bio-2",
    category: "Biotechnology",
    marks: 2,
    question: "Name the three main temperature-dependent stages of PCR.",
    answer: [
      "Denaturation separates DNA strands.",
      "Annealing allows primers to bind; extension lets polymerase synthesize DNA.",
    ],
  },
  {
    id: "bio-5",
    category: "Biotechnology",
    marks: 5,
    question: "Explain the roles of the main reagents used in a PCR reaction.",
    answer: [
      "Template DNA contains the region to be amplified.",
      "Forward and reverse primers define the target boundaries and provide 3′ ends.",
      "Thermostable DNA polymerase extends primers during the extension stage.",
      "dNTPs are the building blocks for new DNA strands.",
      "Magnesium ions and buffer support polymerase activity and reaction conditions.",
    ],
  },
  {
    id: "bio-6",
    category: "Biotechnology",
    marks: 6,
    question: "Outline a classical plasmid-based recombinant DNA cloning workflow.",
    answer: [
      "Choose a vector with a compatible origin of replication, selectable marker, and cloning region.",
      "Prepare the insert and vector, for example by restriction digestion or another assembly method.",
      "Join the insert and vector; DNA ligase can seal compatible DNA ends.",
      "Introduce the construct into competent host cells by transformation.",
      "Select vector-bearing cells and screen colonies for the desired insert.",
      "Verify insert sequence, orientation, and junctions before downstream use.",
    ],
  },
  {
    id: "inf-2",
    category: "Bioinformatics",
    marks: 2,
    question: "What does a BLAST E-value represent?",
    answer: [
      "It estimates the number of matches with a score at least as good that are expected by chance in the searched database.",
      "A lower E-value generally indicates a less likely chance match, but it is not the probability that a hit is true.",
    ],
  },
  {
    id: "inf-5",
    category: "Bioinformatics",
    marks: 5,
    question:
      "Compare global and local sequence alignment and name two alignment scoring considerations.",
    answer: [
      "Global alignment attempts to align sequences across their full lengths.",
      "Local alignment identifies high-scoring matching regions within longer sequences.",
      "Scoring can reward matches and penalize mismatches.",
      "Gap-opening and gap-extension penalties affect how insertions and deletions are represented.",
      "The choice of method and scoring scheme should fit the biological comparison.",
    ],
  },
  {
    id: "inf-6",
    category: "Bioinformatics",
    marks: 6,
    question: "Summarize a reference-based short-read variant analysis workflow.",
    answer: [
      "Inspect raw read quality and sample metadata.",
      "Assess adapters, read quality, and other issues; process reads when justified.",
      "Align reads to an appropriate reference genome and evaluate alignment quality.",
      "Call candidate variants from read evidence.",
      "Filter likely artifacts and review depth, mapping, and sample-level quality.",
      "Annotate and interpret candidates using evidence and context; validate important findings where appropriate.",
    ],
  },
];

export const VIVA_QUESTIONS: VivaQuestion[] = [
  {
    id: "viva-pcr",
    category: "Biotechnology",
    question: "How do the two primers determine which DNA region PCR amplifies?",
    modelAnswer:
      "The primers bind opposite strands on either side of the target. Their 3′ ends point into the region, so polymerase extension copies the intervening segment and repeated cycles enrich products bounded by both primer sites.",
    concepts: [
      {
        label: "Primers bind opposite strands",
        acceptedTerms: ["opposite strands", "both strands", "different strands"],
      },
      {
        label: "They flank the target",
        acceptedTerms: ["flank", "either side", "both ends", "bracket"],
      },
      {
        label: "Their 3′ ends point into the region",
        acceptedTerms: ["3′ end", "3' end", "three-prime"],
      },
    ],
  },
  {
    id: "viva-crispr",
    category: "Biotechnology",
    question: "Why does a CRISPR-Cas9 experiment need both a guide RNA and a compatible PAM?",
    modelAnswer:
      "Guide RNA pairing helps specify the target sequence, while Cas9 also requires a compatible PAM near that target for binding and cleavage. The PAM requirement depends on the Cas9 variant.",
    concepts: [
      {
        label: "Guide RNA pairs with the target",
        acceptedTerms: ["guide", "complementary", "base pair"],
      },
      {
        label: "Cas9 requires a compatible PAM",
        acceptedTerms: ["pam", "protospacer adjacent motif"],
      },
      {
        label: "The PAM depends on the Cas9 variant",
        acceptedTerms: ["variant", "cas9 type", "enzyme variant"],
      },
    ],
  },
  {
    id: "viva-replication",
    category: "Molecular Biology",
    question: "Why is the lagging strand synthesized as Okazaki fragments?",
    modelAnswer:
      "DNA polymerase extends DNA only 5′→3′. Because the parental strands are antiparallel, the lagging-strand template is oriented away from the moving fork; it is copied in short fragments that are later joined by ligase.",
    concepts: [
      {
        label: "DNA polymerase synthesizes 5′→3′",
        acceptedTerms: ["5′→3′", "5' to 3'", "five-prime to three-prime"],
      },
      {
        label: "The strands are antiparallel",
        acceptedTerms: ["antiparallel", "opposite direction"],
      },
      { label: "Ligase joins the fragments", acceptedTerms: ["ligase", "joined", "sealed"] },
    ],
  },
  {
    id: "viva-splicing",
    category: "Molecular Biology",
    question: "What is alternative splicing, and why can it matter?",
    modelAnswer:
      "Alternative splicing joins different combinations of exons from a pre-mRNA. It can produce distinct mature transcripts and protein isoforms from one gene, with patterns that can vary by tissue or developmental context.",
    concepts: [
      {
        label: "Different exon combinations are joined",
        acceptedTerms: ["different exon", "exon combinations", "exons"],
      },
      {
        label: "It produces distinct transcripts or isoforms",
        acceptedTerms: ["isoform", "transcript", "protein forms"],
      },
      {
        label: "Patterns can depend on context",
        acceptedTerms: ["tissue", "development", "context"],
      },
    ],
  },
  {
    id: "viva-inheritance",
    category: "Genetics",
    question: "Why is a 3:1 phenotype ratio from Aa × Aa an expectation rather than a guarantee?",
    modelAnswer:
      "The ratio is based on equal gamete probabilities and random fertilization under complete dominance. A small number of offspring can deviate by chance; observed ratios tend to approach the expected probability with larger samples.",
    concepts: [
      { label: "The ratio is probabilistic", acceptedTerms: ["probability", "expected", "chance"] },
      {
        label: "It assumes complete dominance and equal gametes",
        acceptedTerms: ["complete dominance", "equal gamete", "equal probability"],
      },
      {
        label: "Small samples can deviate",
        acceptedTerms: ["small sample", "sample size", "deviate"],
      },
    ],
  },
  {
    id: "viva-variant",
    category: "Genetics",
    question: "Does finding a missense variant prove that it causes a disease?",
    modelAnswer:
      "No. A missense variant changes an amino acid, but its effect depends on the protein and position, functional evidence, inheritance, population frequency, phenotype, and other evidence. Classification requires a structured evidence review.",
    concepts: [
      {
        label: "A missense variant changes an amino acid",
        acceptedTerms: ["amino acid", "missense"],
      },
      {
        label: "Effect depends on biological and clinical context",
        acceptedTerms: ["context", "position", "protein"],
      },
      {
        label: "Evidence review is needed",
        acceptedTerms: ["evidence", "classification", "review"],
      },
    ],
  },
  {
    id: "viva-blast",
    category: "Bioinformatics",
    question: "Why should you inspect query coverage as well as a BLAST E-value?",
    modelAnswer:
      "A strong local match can cover only a small portion of the query. Coverage shows how much of the query aligns, while the E-value reflects the expected count of chance matches; identity and database context also matter.",
    concepts: [
      {
        label: "A local hit may cover only part of the query",
        acceptedTerms: ["part of the query", "portion", "coverage"],
      },
      {
        label: "E-value estimates chance matches",
        acceptedTerms: ["chance", "expected number", "e-value"],
      },
      {
        label: "Other evidence is also needed",
        acceptedTerms: ["identity", "database", "context"],
      },
    ],
  },
  {
    id: "viva-ngs",
    category: "Bioinformatics",
    question: "Why is a variant call reviewed after a caller reports it?",
    modelAnswer:
      "Calls can be affected by low depth, poor base or mapping quality, strand bias, contamination, and alignment artifacts. Review and filtering assess the read evidence; interpretation then needs biological context and sometimes independent validation.",
    concepts: [
      {
        label: "Read depth or base quality can affect calls",
        acceptedTerms: ["depth", "base quality", "quality"],
      },
      {
        label: "Alignment or mapping artifacts can create false calls",
        acceptedTerms: ["mapping", "alignment", "artifact"],
      },
      {
        label: "Review and context are required",
        acceptedTerms: ["review", "context", "validation"],
      },
    ],
  },
];
