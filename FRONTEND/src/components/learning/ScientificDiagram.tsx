import type { LearningDiagram } from "@/lib/learning-center-content";

type Props = { diagram: LearningDiagram; title: string };

function ProcessBox({
  x,
  label,
  detail,
  accent = "var(--primary)",
  y = 82,
  width = 142,
}: {
  x: number;
  label: string;
  detail: string;
  accent?: string;
  y?: number;
  width?: number;
}) {
  return (
    <g>
      <rect
        x={x - width / 2}
        y={y}
        width={width}
        height="74"
        rx="12"
        fill="var(--background)"
        fillOpacity="0.74"
        stroke={accent}
        strokeOpacity="0.7"
      />
      <text
        x={x}
        y={y + 29}
        textAnchor="middle"
        fill="var(--foreground)"
        fontSize="14"
        fontWeight="700"
      >
        {label}
      </text>
      <text x={x} y={y + 51} textAnchor="middle" fill="var(--muted-foreground)" fontSize="11">
        {detail}
      </text>
    </g>
  );
}

function Arrow({ x1, x2, y = 119 }: { x1: number; x2: number; y?: number }) {
  const direction = x2 > x1 ? 1 : -1;
  const end = x2 - direction * 10;
  return (
    <g fill="none" stroke="var(--muted-foreground)" strokeWidth="2">
      <line x1={x1} y1={y} x2={end} y2={y} />
      <path d={`M${end - direction * 7} ${y - 6} ${end} ${y} ${end - direction * 7} ${y + 6}`} />
    </g>
  );
}

function DiagramContent({ diagram }: { diagram: LearningDiagram }) {
  switch (diagram) {
    case "dna":
      return (
        <>
          <path
            d="M255 32 C430 32 330 78 505 78 S330 124 505 124 S330 170 505 170 S330 208 505 208"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M505 32 C330 32 430 78 255 78 S430 124 255 124 S430 170 255 170 S430 208 255 208"
            fill="none"
            stroke="var(--cyan)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {[44, 75, 106, 137, 168, 199].map((y, index) => {
            const x1 = index % 2 === 0 ? 300 : 350;
            const x2 = index % 2 === 0 ? 460 : 410;
            return (
              <g key={y}>
                <line
                  x1={x1}
                  y1={y}
                  x2={x2}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                <circle cx={x1} cy={y} r="5" fill="var(--primary)" />
                <circle cx={x2} cy={y} r="5" fill="var(--cyan)" />
                <text
                  x={x1 - 20}
                  y={y + 4}
                  textAnchor="middle"
                  fill="var(--foreground)"
                  fontSize="11"
                >
                  {index % 2 === 0 ? "A" : "G"}
                </text>
                <text
                  x={x2 + 20}
                  y={y + 4}
                  textAnchor="middle"
                  fill="var(--foreground)"
                  fontSize="11"
                >
                  {index % 2 === 0 ? "T" : "C"}
                </text>
              </g>
            );
          })}
          <text x="275" y="24" fill="var(--primary)" fontSize="11">
            5′→3′
          </text>
          <text x="468" y="24" fill="var(--cyan)" fontSize="11">
            3′→5′
          </text>
          <text x="380" y="232" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">
            Antiparallel strands · complementary base pairs
          </text>
        </>
      );
    case "expression":
      return (
        <>
          <ProcessBox x={105} label="DNA" detail="gene" accent="var(--primary)" />
          <Arrow x1={181} x2={246} />
          <ProcessBox x={320} label="Pre-mRNA" detail="transcription" accent="var(--cyan)" />
          <Arrow x1={396} x2={461} />
          <ProcessBox x={535} label="mRNA" detail="processing" accent="var(--primary)" />
          <Arrow x1={611} x2={660} />
          <ProcessBox
            x={705}
            label="Protein"
            detail="translation"
            accent="var(--cyan)"
            width={112}
          />
          <text x="380" y="203" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">
            Information flows through regulated steps; processing differs by organism.
          </text>
        </>
      );
    case "inheritance":
      return (
        <>
          <text
            x="380"
            y="35"
            textAnchor="middle"
            fill="var(--foreground)"
            fontSize="14"
            fontWeight="700"
          >
            Aa × Aa · expected offspring genotypes
          </text>
          <text x="320" y="70" textAnchor="middle" fill="var(--cyan)" fontSize="13">
            A
          </text>
          <text x="440" y="70" textAnchor="middle" fill="var(--cyan)" fontSize="13">
            a
          </text>
          <text x="250" y="119" textAnchor="middle" fill="var(--primary)" fontSize="13">
            A
          </text>
          <text x="250" y="177" textAnchor="middle" fill="var(--primary)" fontSize="13">
            a
          </text>
          <rect
            x="280"
            y="82"
            width="200"
            height="116"
            rx="8"
            fill="var(--background)"
            fillOpacity="0.68"
            stroke="var(--border)"
          />
          <line x1="380" y1="82" x2="380" y2="198" stroke="var(--border)" />
          <line x1="280" y1="140" x2="480" y2="140" stroke="var(--border)" />
          {[
            ["AA", 330, 118],
            ["Aa", 430, 118],
            ["Aa", 330, 176],
            ["aa", 430, 176],
          ].map(([label, x, y]) => (
            <text
              key={`${label}-${x}-${y}`}
              x={x as number}
              y={y as number}
              textAnchor="middle"
              fill="var(--foreground)"
              fontSize="16"
              fontWeight="700"
            >
              {label}
            </text>
          ))}
          <text x="380" y="225" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">
            Genotype 1:2:1 · phenotype 3:1 only under complete dominance
          </text>
        </>
      );
    case "mutation":
      return (
        <>
          <ProcessBox x={155} label="Reference" detail="5′-GAA-3′" accent="var(--primary)" />
          <Arrow x1={231} x2={296} />
          <ProcessBox x={370} label="Variant" detail="5′-GAG-3′" accent="var(--cyan)" />
          <Arrow x1={446} x2={511} />
          <ProcessBox
            x={610}
            label="Interpret"
            detail="context matters"
            accent="var(--primary)"
            width={160}
          />
          <text x="370" y="203" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">
            GAA and GAG both encode glutamate; synonymous does not mean effect-free.
          </text>
        </>
      );
    case "pcr":
      return (
        <>
          <ProcessBox
            x={135}
            label="1 · Denature"
            detail="separate strands"
            accent="var(--primary)"
          />
          <Arrow x1={211} x2={286} />
          <ProcessBox x={380} label="2 · Anneal" detail="primers bind" accent="var(--cyan)" />
          <Arrow x1={456} x2={531} />
          <ProcessBox
            x={625}
            label="3 · Extend"
            detail="polymerase copies"
            accent="var(--primary)"
          />
          <path
            d="M625 174 C625 219 135 219 135 174"
            fill="none"
            stroke="var(--muted-foreground)"
            strokeDasharray="5 5"
          />
          <path d="M135 174 129 184 141 184Z" fill="var(--muted-foreground)" />
          <text x="380" y="213" textAnchor="middle" fill="var(--muted-foreground)" fontSize="11">
            Repeated cycles enrich the region between the primers.
          </text>
        </>
      );
    case "cloning":
      return (
        <>
          <circle
            cx="128"
            cy="120"
            r="44"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="7"
            strokeDasharray="230 48"
            transform="rotate(-25 128 120)"
          />
          <path d="M144 82 164 93" stroke="var(--cyan)" strokeWidth="5" strokeLinecap="round" />
          <text
            x="128"
            y="122"
            textAnchor="middle"
            fill="var(--foreground)"
            fontSize="12"
            fontWeight="700"
          >
            Vector
          </text>
          <text x="128" y="139" textAnchor="middle" fill="var(--muted-foreground)" fontSize="10">
            origin · marker
          </text>
          <Arrow x1={180} x2={258} />
          <ProcessBox x={335} label="Assemble" detail="insert + vector" accent="var(--cyan)" />
          <Arrow x1={411} x2={486} />
          <ProcessBox x={580} label="Transform" detail="host cells" accent="var(--primary)" />
          <text x="380" y="203" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">
            Select vector-bearing cells, screen for insert, then verify by sequencing.
          </text>
        </>
      );
    case "crispr":
      return (
        <>
          <ProcessBox x={135} label="Guide RNA" detail="target matching" accent="var(--cyan)" />
          <Arrow x1={211} x2={286} />
          <ProcessBox
            x={380}
            label="Cas9 + PAM"
            detail="target recognition"
            accent="var(--primary)"
          />
          <Arrow x1={456} x2={531} />
          <ProcessBox x={625} label="Cell repair" detail="NHEJ or HDR" accent="var(--cyan)" />
          <text x="380" y="203" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">
            Repair outcome varies; a cut does not guarantee a precise edit.
          </text>
        </>
      );
    case "alignment":
      return (
        <>
          <text x="165" y="92" textAnchor="end" fill="var(--muted-foreground)" fontSize="12">
            Query
          </text>
          <text x="165" y="142" textAnchor="end" fill="var(--muted-foreground)" fontSize="12">
            Subject
          </text>
          {"ATGCA".split("").map((base, index) => {
            const x = 205 + index * 75;
            const subjectBase = index === 3 ? "T" : base;
            return (
              <g key={index}>
                <text
                  x={x}
                  y="92"
                  textAnchor="middle"
                  fill="var(--foreground)"
                  fontFamily="monospace"
                  fontSize="17"
                >
                  {base}
                </text>
                <text
                  x={x}
                  y="142"
                  textAnchor="middle"
                  fill={index === 3 ? "var(--primary)" : "var(--foreground)"}
                  fontFamily="monospace"
                  fontSize="17"
                >
                  {subjectBase}
                </text>
                <text
                  x={x}
                  y="118"
                  textAnchor="middle"
                  fill="var(--muted-foreground)"
                  fontSize="12"
                >
                  {base === subjectBase ? "|" : "·"}
                </text>
              </g>
            );
          })}
          <text x="380" y="191" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">
            Similarity is interpreted with coverage, scoring, and database context.
          </text>
        </>
      );
    case "sequencing":
      return (
        <>
          <ProcessBox
            x={100}
            label="FASTQ"
            detail="reads + quality"
            accent="var(--cyan)"
            width={128}
          />
          <Arrow x1={169} x2={224} />
          <ProcessBox
            x={300}
            label="QC"
            detail="inspect reads"
            accent="var(--primary)"
            width={128}
          />
          <Arrow x1={369} x2={424} />
          <ProcessBox
            x={500}
            label="Align + call"
            detail="reference evidence"
            accent="var(--cyan)"
            width={128}
          />
          <Arrow x1={569} x2={624} />
          <ProcessBox
            x={700}
            label="Interpret"
            detail="review evidence"
            accent="var(--primary)"
            width={112}
          />
          <text x="380" y="203" textAnchor="middle" fill="var(--muted-foreground)" fontSize="12">
            Quality review comes before biological interpretation.
          </text>
        </>
      );
  }
}

export function ScientificDiagram({ diagram, title }: Props) {
  return (
    <div className="dna-model-stage rounded-xl p-3">
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 760 240"
          role="img"
          aria-label={`${title} scientific diagram`}
          className="h-auto min-w-[620px] w-full"
        >
          <DiagramContent diagram={diagram} />
        </svg>
      </div>
    </div>
  );
}
