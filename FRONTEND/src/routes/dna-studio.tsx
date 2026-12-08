import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Dna,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/dna-studio")({
  head: () => ({
    meta: [
      { title: "DNA Visual Studio — BioSeq-Mini" },
      {
        name: "description",
        content: "Explore a DNA sequence as an interactive 2D and 3D double helix.",
      },
    ],
  }),
  component: DnaStudioPage,
});

const BASE_ORDER = ["A", "T", "G", "C"] as const;
type BaseName = (typeof BASE_ORDER)[number];
const BASE_COMPLEMENT: Record<BaseName, BaseName> = { A: "T", T: "A", G: "C", C: "G" };
const BASE_NAMES: Record<BaseName, string> = {
  A: "Adenine",
  T: "Thymine",
  G: "Guanine",
  C: "Cytosine",
};
const BASE_COLORS: Record<BaseName, string> = {
  A: "var(--nuc-a)",
  T: "var(--nuc-t)",
  G: "var(--nuc-g)",
  C: "var(--nuc-c)",
};
const MAX_2D_VISUALIZED_BASE_PAIRS = 2_000;
const MAX_3D_VISUALIZED_BASE_PAIRS = 10;
const HELIX_2D_BASE_PAIR_SPACING = 24;
const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.2;
const MAX_TILT = 1;
const DEFAULT_ROTATION = { x: -0.18, y: 0.45 };
const DNA_VIOLET = "oklch(0.72 0.16 285)";

type Point = { x: number; y: number; depth: number };
type BasePair = {
  index: number;
  base: BaseName;
  complement: BaseName;
  hydrogenBonds: number;
};
type DragPosition = { x: number; y: number };
type NucleotideProjection = { backbone: Point; sugar: Point; base: Point };

function DnaStudioPage() {
  const [input, setInput] = useState("");
  const [sequence, setSequence] = useState("");
  const [error, setError] = useState("");
  const [zoom2d, setZoom2d] = useState(1);
  const [zoom3d, setZoom3d] = useState(1);
  const [rotation, setRotation] = useState(DEFAULT_ROTATION);
  const [selectedPairIndex, setSelectedPairIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const dragPosition = useRef<DragPosition | null>(null);
  const sequenceMapRef = useRef<HTMLDivElement>(null);
  const [sequenceMapScroll, setSequenceMapScroll] = useState({ left: 0, max: 0 });

  const basePairs = useMemo(
    () =>
      sequence
        .slice(0, MAX_2D_VISUALIZED_BASE_PAIRS)
        .split("")
        .map((rawBase, index) => {
          const base = rawBase as BaseName;
          return {
            index,
            base,
            complement: BASE_COMPLEMENT[base],
            hydrogenBonds: base === "A" || base === "T" ? 2 : 3,
          };
        }),
    [sequence],
  );
  const composition = useMemo(() => {
    const counts: Record<string, number> = { A: 0, T: 0, G: 0, C: 0 };
    for (const base of sequence) counts[base] = (counts[base] ?? 0) + 1;
    return counts;
  }, [sequence]);
  const gcContent = sequence
    ? (((composition["G"] ?? 0) + (composition["C"] ?? 0)) / sequence.length) * 100
    : 0;
  const selectedPair = basePairs.find((pair) => pair.index === selectedPairIndex) ?? null;
  const hasMorePairs = sequence.length > MAX_2D_VISUALIZED_BASE_PAIRS;
  const modelBasePairs = useMemo(
    () => basePairs.slice(0, MAX_3D_VISUALIZED_BASE_PAIRS),
    [basePairs],
  );
  const helix3d = useMemo(
    () => projectHelix(modelBasePairs, rotation.x, rotation.y, zoom3d),
    [modelBasePairs, rotation, zoom3d],
  );

  useEffect(() => {
    if (!isPlaying) return;
    let frameId = 0;
    let lastUpdate = 0;
    const animate = (time: number) => {
      if (time - lastUpdate >= 33) {
        lastUpdate = time;
        setRotation((current) => ({ ...current, y: current.y + 0.012 }));
      }
      frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying]);

  useEffect(() => {
    const sequenceMap = sequenceMapRef.current;
    if (!sequenceMap) return;

    const updateScrollMetrics = () => {
      setSequenceMapScroll({
        left: sequenceMap.scrollLeft,
        max: Math.max(0, sequenceMap.scrollWidth - sequenceMap.clientWidth),
      });
    };

    updateScrollMetrics();
    const resizeObserver = new ResizeObserver(updateScrollMetrics);
    resizeObserver.observe(sequenceMap);
    return () => resizeObserver.disconnect();
  }, [sequence, zoom2d]);

  function visualizeSequence() {
    const normalized = input.replace(/\s/g, "").toUpperCase();
    if (!normalized) {
      setSequence("");
      setSelectedPairIndex(null);
      setIsPlaying(false);
      setError("Enter a DNA sequence to visualize.");
      return;
    }
    if (!/^[ATGC]+$/.test(normalized)) {
      setSequence("");
      setSelectedPairIndex(null);
      setIsPlaying(false);
      setError("DNA sequences can contain only A, T, G, and C.");
      return;
    }

    setInput(normalized);
    setSequence(normalized);
    setSelectedPairIndex(0);
    setIsPlaying(false);
    setError("");
    setZoom2d(1);
    setZoom3d(1);
    setRotation(DEFAULT_ROTATION);
    sequenceMapRef.current?.scrollTo({ left: 0 });
  }

  function clearSequence() {
    setInput("");
    setSequence("");
    setSelectedPairIndex(null);
    setIsPlaying(false);
    setError("");
    setZoom2d(1);
    setZoom3d(1);
    setRotation(DEFAULT_ROTATION);
    sequenceMapRef.current?.scrollTo({ left: 0 });
  }

  function scrollSequenceMap(direction: -1 | 1) {
    const sequenceMap = sequenceMapRef.current;
    if (!sequenceMap) return;
    sequenceMap.scrollBy({
      left: direction * Math.max(sequenceMap.clientWidth * 0.8, 240),
      behavior: "smooth",
    });
  }

  function rotateBy(horizontal: number, vertical = 0) {
    setRotation((current) => ({
      x: clamp(current.x + vertical, -MAX_TILT, MAX_TILT),
      y: current.y + horizontal,
    }));
  }

  function handlePointerMove(event: PointerEvent<SVGSVGElement>) {
    if (!dragPosition.current) return;
    const deltaX = event.clientX - dragPosition.current.x;
    const deltaY = event.clientY - dragPosition.current.y;
    dragPosition.current = { x: event.clientX, y: event.clientY };
    rotateBy(deltaX * 0.012, deltaY * 0.012);
  }

  function handleViewerKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    const rotations: Record<string, [number, number]> = {
      ArrowLeft: [-0.12, 0],
      ArrowRight: [0.12, 0],
      ArrowUp: [0, -0.12],
      ArrowDown: [0, 0.12],
    };
    const movement = rotations[event.key];
    if (movement) {
      event.preventDefault();
      rotateBy(...movement);
    }
  }

  function handlePairKeyDown(event: KeyboardEvent<SVGGElement>, index: number) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setSelectedPairIndex(index);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 05 · DNA Studio"
        title="DNA Visual Studio"
        description="Inspect base-pairing, sequence composition, and a rotatable schematic double helix."
        action={
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-cyan/20 bg-cyan/5 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-cyan md:self-auto">
            <span className="dna-live-indicator size-1.5 rounded-full bg-cyan" />
            Sequence lab
          </div>
        }
      />

      <section
        className="dna-studio-panel panel relative space-y-4 overflow-hidden p-5 md:p-6"
        aria-label="DNA sequence input"
      >
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-cyan/20 bg-cyan/8 text-cyan shadow-[0_0_24px_oklch(0.797_0.134_211.5_/_10%)]">
            <Dna className="size-5" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cyan">
              Sequence input
            </p>
            <h2 className="mt-1 text-base font-semibold">Load a DNA sequence</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Paste bases using A, T, G, and C. Spaces and line breaks are ignored.
            </p>
          </div>
        </div>
        <label htmlFor="dna-studio-sequence" className="sr-only">
          DNA sequence
        </label>
        <textarea
          id="dna-studio-sequence"
          aria-label="DNA sequence"
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            setSequence("");
            setSelectedPairIndex(null);
            setIsPlaying(false);
            setError("");
          }}
          onKeyDown={(event) => {
            if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
              visualizeSequence();
            }
          }}
          placeholder="Paste or type a DNA sequence (A, T, G, C)"
          rows={4}
          className="min-h-28 w-full resize-y rounded-xl border border-cyan/15 bg-background/60 p-4 font-mono text-sm leading-6 text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-cyan/50 focus:ring-2 focus:ring-cyan/10"
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            onClick={visualizeSequence}
            className="shadow-[0_6px_20px_oklch(0.797_0.134_211.5_/_12%)]"
          >
            <Sparkles aria-hidden="true" />
            Visualize sequence
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={clearSequence}
            className="border-border/80 bg-background/30"
          >
            Clear
          </Button>
          {sequence && (
            <span className="ml-auto inline-flex items-center gap-2 rounded-full border border-cyan/15 bg-cyan/5 px-3 py-1.5 font-mono text-xs text-cyan">
              {sequence.length.toLocaleString()} bp analyzed
            </span>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(18rem,0.85fr)]">
        <section
          className="dna-studio-panel panel min-w-0 overflow-hidden p-4 md:p-5"
          aria-label="3D DNA visualization"
        >
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <VisualizationHeading
              eyebrow="Interactive model"
              title="3D double helix"
              subtitle="Drag to orbit · select a base pair · use arrow keys when focused"
            />
            <div className="flex flex-wrap items-center gap-1">
              <ZoomControls
                label="3D"
                zoom={zoom3d}
                disabled={!sequence}
                onZoomChange={setZoom3d}
                onReset={() => {
                  setZoom3d(1);
                  setRotation(DEFAULT_ROTATION);
                }}
              />
              <Button
                type="button"
                variant={isPlaying ? "secondary" : "outline"}
                size="sm"
                aria-label={isPlaying ? "Pause rotation" : "Play rotation"}
                title={isPlaying ? "Pause rotation" : "Play rotation"}
                disabled={!sequence}
                onClick={() => setIsPlaying((playing) => !playing)}
                className="border-cyan/20"
              >
                {isPlaying ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                <span className="hidden sm:inline">{isPlaying ? "Pause" : "Auto-rotate"}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Rotate helix left"
                title="Rotate left"
                disabled={!sequence}
                onClick={() => rotateBy(-0.3)}
              >
                <RotateCcw aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Rotate helix right"
                title="Rotate right"
                disabled={!sequence}
                onClick={() => rotateBy(0.3)}
              >
                <RotateCw aria-hidden="true" />
              </Button>
            </div>
          </div>
          <div className="dna-model-stage rounded-xl">
            {sequence ? (
              <svg
                viewBox="0 0 800 520"
                role="group"
                aria-label="Interactive 3D DNA double helix"
                aria-roledescription="3D DNA model; drag to rotate"
                tabIndex={0}
                data-rotation-x={rotation.x.toFixed(2)}
                data-rotation-y={rotation.y.toFixed(2)}
                className="relative z-10 h-[360px] w-full touch-none cursor-grab select-none outline-none focus-visible:ring-2 focus-visible:ring-primary active:cursor-grabbing sm:h-[480px]"
                onPointerDown={(event) => {
                  dragPosition.current = { x: event.clientX, y: event.clientY };
                  if (event.target instanceof SVGElement) {
                    event.target.setPointerCapture(event.pointerId);
                  }
                }}
                onPointerMove={handlePointerMove}
                onPointerUp={() => {
                  dragPosition.current = null;
                }}
                onPointerCancel={() => {
                  dragPosition.current = null;
                }}
                onKeyDown={handleViewerKeyDown}
              >
                <Helix3d
                  helix={helix3d}
                  basePairs={modelBasePairs}
                  selectedPairIndex={selectedPairIndex}
                  onSelectPair={setSelectedPairIndex}
                  onPairKeyDown={handlePairKeyDown}
                />
              </svg>
            ) : (
              <div className="relative z-10 grid min-h-[360px] place-items-center sm:min-h-[480px]">
                <EmptyVisualization label="3D double helix" />
              </div>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <BaseLegend />
            <p className="text-[10px] text-muted-foreground">
              {sequence
                ? `${modelBasePairs.length} of ${sequence.length.toLocaleString()} bp in 3D`
                : "Waiting for a sequence"}
              {sequence.length > MAX_3D_VISUALIZED_BASE_PAIRS
                ? ` · first ${MAX_3D_VISUALIZED_BASE_PAIRS} shown for clarity`
                : ""}
            </p>
          </div>
        </section>

        <aside className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
          <section className="dna-studio-panel panel p-5" aria-label="Sequence information panel">
            <div className="mb-4 flex items-start justify-between gap-3">
              <VisualizationHeading
                eyebrow="Sequence profile"
                title="Composition"
                subtitle="Calculated from the submitted strand"
              />
              {sequence && (
                <span className="shrink-0 rounded-full border border-violet-400/20 bg-violet-400/8 px-2.5 py-1 font-mono text-[10px] text-violet-200">
                  {sequence.length.toLocaleString()} bp
                </span>
              )}
            </div>
            {sequence ? (
              <>
                <div className="mb-4 grid grid-cols-2 gap-2">
                  <MetricCard label="Base pairs" value={sequence.length.toLocaleString()} />
                  <MetricCard
                    label="GC content"
                    value={`${gcContent.toFixed(1)}%`}
                    accent="violet"
                  />
                </div>
                <div className="space-y-3" aria-label="Nucleotide composition">
                  {BASE_ORDER.map((base) => {
                    const count = composition[base] ?? 0;
                    const percent = (count / sequence.length) * 100;
                    return (
                      <div
                        key={base}
                        aria-label={`${BASE_NAMES[base]}: ${count} (${percent.toFixed(1)}%)`}
                      >
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="grid size-5 place-items-center rounded-md font-mono text-[10px] font-bold text-background"
                              style={{ backgroundColor: BASE_COLORS[base] }}
                            >
                              {base}
                            </span>
                            <span className="text-muted-foreground">{BASE_NAMES[base]}</span>
                          </span>
                          <span className="font-mono text-foreground">
                            {count}{" "}
                            <span className="text-muted-foreground">· {percent.toFixed(1)}%</span>
                          </span>
                        </div>
                        <div className="h-1 overflow-hidden rounded-full bg-background/80">
                          <div
                            className="h-full rounded-full transition-[width] duration-500"
                            style={{ width: `${percent}%`, backgroundColor: BASE_COLORS[base] }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="rounded-lg border border-border/60 bg-background/25 p-4 text-sm text-muted-foreground">
                Sequence length, GC content, and nucleotide composition appear here after analysis.
              </p>
            )}
          </section>

          <section
            className="dna-studio-panel panel p-5"
            aria-label="Selected base pair information"
          >
            <VisualizationHeading
              eyebrow="Pair inspector"
              title="Nucleotide details"
              subtitle="Select a rung in either model"
            />
            {selectedPair ? (
              <>
                <div className="mb-4 flex items-center justify-between">
                  <span className="font-mono text-xs text-muted-foreground">
                    Position {selectedPair.index + 1} of {sequence.length}
                  </span>
                  <span className="rounded-full border border-cyan/20 bg-cyan/5 px-2.5 py-1 font-mono text-[10px] text-cyan">
                    Watson–Crick
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[selectedPair.base, selectedPair.complement].map((base, index) => (
                    <div
                      key={`${base}-${index}`}
                      className="rounded-xl border border-border/70 bg-background/35 p-3"
                    >
                      <span
                        className="font-mono text-2xl font-semibold"
                        style={{ color: BASE_COLORS[base] }}
                      >
                        {base}
                      </span>
                      <p className="mt-1 text-xs font-medium">{BASE_NAMES[base]}</p>
                      <p className="mt-0.5 text-[10px] text-muted-foreground">
                        {index === 0 ? "Input strand" : "Complementary strand"}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between rounded-xl border border-cyan/15 bg-cyan/5 px-3 py-2.5">
                  <span className="text-xs text-muted-foreground">Hydrogen bonds</span>
                  <span className="inline-flex items-center gap-2 font-mono text-sm text-cyan">
                    <span className="inline-flex gap-1" aria-hidden="true">
                      {Array.from({ length: selectedPair.hydrogenBonds }, (_, index) => (
                        <span
                          key={index}
                          className="h-3 w-1 rounded-full bg-cyan shadow-[0_0_8px_var(--cyan)]"
                        />
                      ))}
                    </span>
                    {selectedPair.hydrogenBonds}
                  </span>
                </div>
                <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
                  Canonical A–T pairs have 2 hydrogen bonds; G–C pairs have 3. This is an idealized
                  schematic, not an atomic-coordinate model.
                </p>
              </>
            ) : (
              <p className="rounded-lg border border-border/60 bg-background/25 p-4 text-sm text-muted-foreground">
                Generate a sequence, then select a base pair to inspect its nucleotides and bonds.
              </p>
            )}
          </section>
        </aside>
      </div>

      <section
        className="dna-studio-panel panel min-w-0 overflow-hidden p-4 md:p-5"
        aria-label="2D DNA visualization"
      >
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <VisualizationHeading
            eyebrow="Sequence map"
            title="2D base-pair view"
            subtitle="Select a pair to inspect its nucleotide names and canonical hydrogen bonds"
          />
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-1"
              role="group"
              aria-label="2D sequence scroll controls"
            >
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Scroll sequence map left"
                title="Scroll sequence map left"
                disabled={!sequence || sequenceMapScroll.left <= 0}
                onClick={() => scrollSequenceMap(-1)}
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Scroll sequence map right"
                title="Scroll sequence map right"
                disabled={!sequence || sequenceMapScroll.left >= sequenceMapScroll.max - 1}
                onClick={() => scrollSequenceMap(1)}
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
            <ZoomControls
              label="2D"
              zoom={zoom2d}
              disabled={!sequence}
              onZoomChange={setZoom2d}
              onReset={() => setZoom2d(1)}
            />
          </div>
        </div>
        <div
          ref={sequenceMapRef}
          className="dna-model-stage dna-model-stage--scrollable min-h-72 overflow-x-auto overflow-y-hidden rounded-xl p-3"
          aria-label="Scrollable 2D DNA base-pair map"
          tabIndex={0}
          onScroll={(event) => {
            const sequenceMap = event.currentTarget;
            setSequenceMapScroll({
              left: sequenceMap.scrollLeft,
              max: Math.max(0, sequenceMap.scrollWidth - sequenceMap.clientWidth),
            });
          }}
        >
          {sequence ? (
            <div className="relative z-10 min-h-64">
              <Helix2d
                basePairs={basePairs}
                zoom={zoom2d}
                selectedPairIndex={selectedPairIndex}
                onSelectPair={setSelectedPairIndex}
                onPairKeyDown={handlePairKeyDown}
              />
            </div>
          ) : (
            <div className="relative z-10">
              <EmptyVisualization label="2D double helix" />
            </div>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <BaseLegend />
          <p className="text-[10px] text-muted-foreground">
            {sequence
              ? `${basePairs.length.toLocaleString()} of ${sequence.length.toLocaleString()} bp shown${hasMorePairs ? ` · first ${MAX_2D_VISUALIZED_BASE_PAIRS.toLocaleString()} shown for performance` : " · scroll horizontally to explore"}`
              : "Waiting for a sequence"}
          </p>
        </div>
      </section>
    </div>
  );
}

function VisualizationHeading({
  title,
  subtitle,
  eyebrow,
}: {
  title: string;
  subtitle: string;
  eyebrow?: string;
}) {
  return (
    <div className="min-w-0">
      {eyebrow && (
        <p className="mb-1 font-mono text-[9px] uppercase tracking-[0.16em] text-cyan/80">
          {eyebrow}
        </p>
      )}
      <h2 className="font-semibold tracking-tight">{title}</h2>
      <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
    </div>
  );
}

function MetricCard({
  label,
  value,
  accent = "cyan",
}: {
  label: string;
  value: string;
  accent?: "cyan" | "violet";
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-background/35 p-3">
      <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <p
        className={`mt-1 font-mono text-xl font-semibold ${accent === "violet" ? "text-violet-200" : "text-cyan"}`}
      >
        {value}
      </p>
    </div>
  );
}

function ZoomControls({
  label,
  zoom,
  disabled,
  onZoomChange,
  onReset,
}: {
  label: string;
  zoom: number;
  disabled: boolean;
  onZoomChange: (zoom: number) => void;
  onReset: () => void;
}) {
  return (
    <div className="flex items-center gap-1" aria-label={`${label} zoom controls`}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Zoom out ${label}`}
        title="Zoom out"
        disabled={disabled || zoom <= MIN_ZOOM}
        onClick={() => onZoomChange(Math.max(MIN_ZOOM, zoom - ZOOM_STEP))}
      >
        <Minus aria-hidden="true" />
      </Button>
      <span className="min-w-12 text-center font-mono text-[11px] text-muted-foreground">
        {Math.round(zoom * 100)}%
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Zoom in ${label}`}
        title="Zoom in"
        disabled={disabled || zoom >= MAX_ZOOM}
        onClick={() => onZoomChange(Math.min(MAX_ZOOM, zoom + ZOOM_STEP))}
      >
        <Plus aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Reset ${label} view`}
        title="Reset view"
        disabled={disabled}
        onClick={onReset}
      >
        <RotateCcw aria-hidden="true" />
      </Button>
    </div>
  );
}

function Helix2d({
  basePairs,
  zoom,
  selectedPairIndex,
  onSelectPair,
  onPairKeyDown,
}: {
  basePairs: BasePair[];
  zoom: number;
  selectedPairIndex: number | null;
  onSelectPair: (index: number) => void;
  onPairKeyDown: (event: KeyboardEvent<SVGGElement>, index: number) => void;
}) {
  const spacing = HELIX_2D_BASE_PAIR_SPACING;
  const width = Math.max(280, 72 + Math.max(basePairs.length - 1, 0) * spacing);
  const height = 270;
  const left = (width - Math.max(basePairs.length - 1, 0) * spacing) / 2;
  const points = basePairs.map((pair) => {
    const x = left + pair.index * spacing;
    const phase = pair.index * 0.58;
    return {
      ...pair,
      x,
      upperY: 95 + Math.sin(phase) * 42,
      lowerY: 185 - Math.sin(phase) * 42,
    };
  });

  return (
    <div className="flex w-full justify-center" style={{ minWidth: `${width * zoom}px` }}>
      <svg
        width={width * zoom}
        height={height * zoom}
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label="2D DNA double helix showing complementary base pairs"
        className="max-w-none shrink-0"
      >
        <defs>
          <filter id="dna-2d-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
          <linearGradient id="dna-2d-first-strand" x1="0" x2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.5" />
            <stop offset="50%" stopColor="var(--primary)" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="dna-2d-second-strand" x1="0" x2="1">
            <stop offset="0%" stopColor="var(--cyan)" stopOpacity="0.5" />
            <stop offset="50%" stopColor="var(--cyan)" />
            <stop offset="100%" stopColor="var(--cyan)" stopOpacity="0.5" />
          </linearGradient>
        </defs>
        <line x1="20" y1="238" x2={width - 12} y2="238" stroke="var(--border)" strokeWidth="1" />
        {points.map((point) => (
          <g key={point.index}>
            <line
              x1={point.x}
              y1={point.upperY}
              x2={point.x}
              y2={point.lowerY}
              stroke="var(--muted-foreground)"
              strokeOpacity={0.32 + Math.abs(Math.sin(point.index * 0.58)) * 0.38}
              strokeWidth="2"
            />
            {point.index % 10 === 0 && (
              <>
                <line
                  x1={point.x}
                  y1="234"
                  x2={point.x}
                  y2="242"
                  stroke="var(--muted-foreground)"
                  strokeWidth="1"
                />
                <text
                  x={point.x}
                  y="258"
                  textAnchor="middle"
                  fill="var(--muted-foreground)"
                  fontSize="9"
                >
                  {point.index + 1}
                </text>
              </>
            )}
          </g>
        ))}
        <polyline
          points={points.map((point) => `${point.x},${point.upperY}`).join(" ")}
          fill="none"
          stroke="url(#dna-2d-first-strand)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.22"
          filter="url(#dna-2d-glow)"
        />
        <polyline
          points={points.map((point) => `${point.x},${point.upperY}`).join(" ")}
          fill="none"
          stroke="url(#dna-2d-first-strand)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polyline
          points={points.map((point) => `${point.x},${point.lowerY}`).join(" ")}
          fill="none"
          stroke="url(#dna-2d-second-strand)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.22"
          filter="url(#dna-2d-glow)"
        />
        <polyline
          points={points.map((point) => `${point.x},${point.lowerY}`).join(" ")}
          fill="none"
          stroke="url(#dna-2d-second-strand)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((point) => {
          const selected = point.index === selectedPairIndex;
          return (
            <g
              key={`bases-${point.index}`}
              role="button"
              tabIndex={0}
              aria-label={`Select base pair ${point.index + 1}: ${point.base}–${point.complement}`}
              aria-pressed={selected}
              style={{ cursor: "pointer" }}
              onClick={() => onSelectPair(point.index)}
              onKeyDown={(event) => onPairKeyDown(event, point.index)}
            >
              <line
                x1={point.x}
                y1={point.upperY}
                x2={point.x}
                y2={point.lowerY}
                stroke="var(--cyan)"
                strokeOpacity="0.15"
                strokeWidth="1"
              />
              <HydrogenBonds
                first={{ x: point.x, y: point.upperY, depth: 0 }}
                second={{ x: point.x, y: point.lowerY, depth: 0 }}
                count={point.hydrogenBonds}
                selected={selected}
              />
              {selected && (
                <>
                  <circle
                    cx={point.x}
                    cy={point.upperY}
                    r="12"
                    fill="var(--primary)"
                    fillOpacity="0.12"
                  />
                  <circle
                    cx={point.x}
                    cy={point.lowerY}
                    r="12"
                    fill="var(--primary)"
                    fillOpacity="0.12"
                  />
                </>
              )}
              <BaseMarker base={point.base} x={point.x} y={point.upperY} />
              <BaseMarker base={point.complement} x={point.x} y={point.lowerY} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function BaseMarker({ base, x, y }: { base: BaseName; x: number; y: number }) {
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r="8"
        fill={BASE_COLORS[base]}
        stroke="var(--background)"
        strokeWidth="1.5"
      />
      <text
        x={x}
        y={y + 3}
        textAnchor="middle"
        fill="var(--background)"
        fontFamily="var(--font-mono)"
        fontSize="8"
        fontWeight="700"
        pointerEvents="none"
      >
        {base}
      </text>
    </g>
  );
}

function HydrogenBonds({
  first,
  second,
  count,
  selected,
}: {
  first: Point;
  second: Point;
  count: number;
  selected: boolean;
}) {
  const dx = second.x - first.x;
  const dy = second.y - first.y;
  const length = Math.hypot(dx, dy) || 1;
  const normalX = -dy / length;
  const normalY = dx / length;
  const start = 0.27;
  const end = 0.73;
  const spacing = 3.5;
  const color = selected ? DNA_VIOLET : "var(--cyan)";

  return (
    <g aria-hidden="true" pointerEvents="none">
      {Array.from({ length: count }, (_, index) => {
        const offset = (index - (count - 1) / 2) * spacing;
        const x1 = first.x + dx * start + normalX * offset;
        const y1 = first.y + dy * start + normalY * offset;
        const x2 = first.x + dx * end + normalX * offset;
        const y2 = first.y + dy * end + normalY * offset;
        return (
          <g key={index}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={color}
              strokeWidth="4"
              strokeOpacity="0.08"
              strokeLinecap="round"
            />
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={color}
              strokeWidth={selected ? "1.6" : "1.2"}
              strokeOpacity="0.82"
              strokeDasharray="2 2"
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </g>
  );
}

type HelixProjection = {
  firstStrand: NucleotideProjection[];
  secondStrand: NucleotideProjection[];
};

function projectHelix(
  basePairs: BasePair[],
  rotationX: number,
  rotationY: number,
  zoom: number,
): HelixProjection {
  const centerX = 400;
  const centerY = 260;
  const axialSpacing = 0.32;
  const cosX = Math.cos(rotationX);
  const sinX = Math.sin(rotationX);
  const cosY = Math.cos(rotationY);
  const sinY = Math.sin(rotationY);

  function project(index: number, strand: 0 | 1, radius: number): Point {
    const angle = index * ((Math.PI * 2) / 10) + strand * Math.PI;
    const x = Math.cos(angle) * radius;
    const y = (index - (basePairs.length - 1) / 2) * axialSpacing;
    const z = Math.sin(angle) * radius;
    const rotatedX = x * cosY + z * sinY;
    const rotatedZ = -x * sinY + z * cosY;
    const rotatedY = y * cosX - rotatedZ * sinX;
    const depth = y * sinX + rotatedZ * cosX;
    const perspective = 12 / (12 - depth);
    const scale = 132 * zoom * perspective;
    return {
      x: centerX + rotatedX * scale,
      y: centerY - rotatedY * scale,
      depth,
    };
  }

  return {
    firstStrand: basePairs.map((pair) => ({
      backbone: project(pair.index, 0, 1.12),
      sugar: project(pair.index, 0, 0.76),
      base: project(pair.index, 0, 0.36),
    })),
    secondStrand: basePairs.map((pair) => ({
      backbone: project(pair.index, 1, 1.12),
      sugar: project(pair.index, 1, 0.76),
      base: project(pair.index, 1, 0.36),
    })),
  };
}

function Helix3d({
  helix,
  basePairs,
  selectedPairIndex,
  onSelectPair,
  onPairKeyDown,
}: {
  helix: HelixProjection;
  basePairs: BasePair[];
  selectedPairIndex: number | null;
  onSelectPair: (index: number) => void;
  onPairKeyDown: (event: KeyboardEvent<SVGGElement>, index: number) => void;
}) {
  const segments = [
    ...makeSegments(
      helix.firstStrand.map((nucleotide) => nucleotide.backbone),
      "url(#dna-backbone-a)",
    ),
    ...makeSegments(
      helix.secondStrand.map((nucleotide) => nucleotide.backbone),
      "url(#dna-backbone-b)",
    ),
  ].sort((a, b) => a.depth - b.depth);
  const pairs = basePairs
    .map((pair, index) => ({
      pair,
      first: helix.firstStrand[index]!,
      second: helix.secondStrand[index]!,
      depth: (helix.firstStrand[index]!.base.depth + helix.secondStrand[index]!.base.depth) / 2,
    }))
    .sort((a, b) => a.depth - b.depth);
  const labelPointsByPair = resolveBaseLabelPositions(pairs);
  const drawables = [
    ...segments.map((segment, index) => ({
      kind: "backbone" as const,
      key: `backbone-${index}`,
      depth: segment.depth,
      segment,
    })),
    ...pairs.map((pair) => ({
      kind: "pair" as const,
      key: `pair-${pair.pair.index}`,
      ...pair,
    })),
  ].sort((a, b) => a.depth - b.depth);

  return (
    <>
      <defs>
        <radialGradient id="dna-3d-backdrop">
          <stop offset="0%" stopColor="var(--cyan)" stopOpacity="0.08" />
          <stop offset="100%" stopColor="var(--cyan)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dna-backbone-a" x1="0" x2="1">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.5" />
          <stop offset="50%" stopColor="var(--primary)" />
          <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id="dna-backbone-b" x1="0" x2="1">
          <stop offset="0%" stopColor={DNA_VIOLET} stopOpacity="0.5" />
          <stop offset="50%" stopColor={DNA_VIOLET} />
          <stop offset="100%" stopColor={DNA_VIOLET} stopOpacity="0.5" />
        </linearGradient>
        <filter id="dna-3d-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <ellipse cx="400" cy="260" rx="370" ry="245" fill="url(#dna-3d-backdrop)" />
      {drawables.map((drawable) => {
        if (drawable.kind === "backbone") {
          const { segment } = drawable;
          return (
            <g key={drawable.key}>
              <line
                x1={segment.first.x}
                y1={segment.first.y}
                x2={segment.second.x}
                y2={segment.second.y}
                stroke={segment.color}
                strokeOpacity={segment.opacity * 0.14}
                strokeWidth="9"
                strokeLinecap="round"
                filter="url(#dna-3d-glow)"
              />
              <line
                x1={segment.first.x}
                y1={segment.first.y}
                x2={segment.second.x}
                y2={segment.second.y}
                stroke={segment.color}
                strokeOpacity={segment.opacity}
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>
          );
        }

        const { pair, first, second } = drawable;
        const selected = pair.index === selectedPairIndex;
        const [firstBase, secondBase] = labelPointsByPair.get(pair.index)!;
        return (
          <g
            key={drawable.key}
            role="button"
            tabIndex={0}
            aria-label={`Select base pair ${pair.index + 1}: ${pair.base}–${pair.complement}`}
            aria-pressed={selected}
            style={{ cursor: "pointer" }}
            onClick={() => onSelectPair(pair.index)}
            onKeyDown={(event) => onPairKeyDown(event, pair.index)}
          >
            <line
              x1={first.backbone.x}
              y1={first.backbone.y}
              x2={first.sugar.x}
              y2={first.sugar.y}
              stroke="var(--primary)"
              strokeOpacity="0.5"
              strokeWidth="1.5"
            />
            <line
              x1={second.backbone.x}
              y1={second.backbone.y}
              x2={second.sugar.x}
              y2={second.sugar.y}
              stroke={DNA_VIOLET}
              strokeOpacity="0.5"
              strokeWidth="1.5"
            />
            <line
              x1={first.sugar.x}
              y1={first.sugar.y}
              x2={first.base.x}
              y2={first.base.y}
              stroke="var(--cyan)"
              strokeOpacity="0.56"
              strokeWidth="1.2"
            />
            <line
              x1={second.sugar.x}
              y1={second.sugar.y}
              x2={second.base.x}
              y2={second.base.y}
              stroke={DNA_VIOLET}
              strokeOpacity="0.56"
              strokeWidth="1.2"
            />
            <line
              x1={first.base.x}
              y1={first.base.y}
              x2={firstBase.x}
              y2={firstBase.y}
              stroke="var(--cyan)"
              strokeOpacity="0.55"
              strokeWidth="1"
              strokeDasharray="1 2"
            />
            <line
              x1={second.base.x}
              y1={second.base.y}
              x2={secondBase.x}
              y2={secondBase.y}
              stroke={DNA_VIOLET}
              strokeOpacity="0.55"
              strokeWidth="1"
              strokeDasharray="1 2"
            />
            <line
              x1={firstBase.x}
              y1={firstBase.y}
              x2={secondBase.x}
              y2={secondBase.y}
              stroke="var(--cyan)"
              strokeOpacity="0.16"
              strokeWidth="1.5"
            />
            <HydrogenBonds
              first={firstBase}
              second={secondBase}
              count={pair.hydrogenBonds}
              selected={selected}
            />
            {[first, second].map((nucleotide, strandIndex) => {
              const base = strandIndex === 0 ? pair.base : pair.complement;
              const strandColor = strandIndex === 0 ? "var(--primary)" : DNA_VIOLET;
              return (
                <g key={`${pair.index}-${strandIndex}`}>
                  <circle
                    cx={nucleotide.backbone.x}
                    cy={nucleotide.backbone.y}
                    r="4.5"
                    fill={strandColor}
                    stroke="var(--background)"
                    strokeWidth="1.4"
                  >
                    <title>{`Phosphate group at position ${pair.index + 1}`}</title>
                  </circle>
                  <polygon
                    points={polygonPoints(nucleotide.sugar.x, nucleotide.sugar.y, 5.5)}
                    fill={strandColor}
                    fillOpacity="0.8"
                    stroke="var(--foreground)"
                    strokeOpacity="0.45"
                    strokeWidth="0.8"
                  >
                    <title>{`Deoxyribose sugar at position ${pair.index + 1}`}</title>
                  </polygon>
                  {selected && (
                    <circle
                      cx={strandIndex === 0 ? firstBase.x : secondBase.x}
                      cy={strandIndex === 0 ? firstBase.y : secondBase.y}
                      r="13"
                      fill={DNA_VIOLET}
                      fillOpacity="0.12"
                      stroke={DNA_VIOLET}
                      strokeOpacity="0.7"
                      strokeWidth="1"
                    />
                  )}
                  <circle
                    cx={strandIndex === 0 ? firstBase.x : secondBase.x}
                    cy={strandIndex === 0 ? firstBase.y : secondBase.y}
                    r="9"
                    fill={BASE_COLORS[base]}
                    fillOpacity={0.78 + Math.min(Math.max(nucleotide.base.depth * 0.08, 0), 0.18)}
                    stroke="var(--background)"
                    strokeWidth="1.5"
                  />
                  <text
                    x={strandIndex === 0 ? firstBase.x : secondBase.x}
                    y={(strandIndex === 0 ? firstBase.y : secondBase.y) + 3.5}
                    textAnchor="middle"
                    fill="var(--background)"
                    fontFamily="var(--font-mono)"
                    fontSize="10"
                    fontWeight="800"
                    pointerEvents="none"
                  >
                    {base}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </>
  );
}

function polygonPoints(x: number, y: number, radius: number) {
  return Array.from({ length: 5 }, (_, index) => {
    const angle = (index * 2 * Math.PI) / 5 - Math.PI / 2;
    return `${x + Math.cos(angle) * radius},${y + Math.sin(angle) * radius}`;
  }).join(" ");
}

function resolveBaseLabelPositions(
  pairs: {
    pair: BasePair;
    first: NucleotideProjection;
    second: NucleotideProjection;
  }[],
): Map<number, [Point, Point]> {
  const minimumDistance = 26;
  const positionsByPair = new Map<number, [Point, Point]>();

  for (const { pair, first, second } of pairs) {
    const [firstBase, secondBase] = separateProjectedBases(first.base, second.base);
    positionsByPair.set(pair.index, [firstBase, secondBase]);
  }

  const points = Array.from(positionsByPair.entries()).flatMap(([pairIndex, positions]) =>
    positions.map((point, strandIndex) => ({ pairIndex, point, strandIndex })),
  );

  for (let iteration = 0; iteration < 32; iteration++) {
    let adjusted = false;

    for (let firstIndex = 0; firstIndex < points.length; firstIndex++) {
      for (let secondIndex = firstIndex + 1; secondIndex < points.length; secondIndex++) {
        const first = points[firstIndex]!;
        const second = points[secondIndex]!;
        let dx = second.point.x - first.point.x;
        let dy = second.point.y - first.point.y;
        let distance = Math.hypot(dx, dy);

        if (distance >= minimumDistance) continue;

        if (distance < 0.001) {
          dx = firstIndex % 2 === 0 ? 1 : -1;
          dy = 0;
          distance = 1;
        }

        const offset = (minimumDistance - distance) / 2;
        const directionX = dx / distance;
        const directionY = dy / distance;
        first.point.x -= directionX * offset;
        first.point.y -= directionY * offset;
        second.point.x += directionX * offset;
        second.point.y += directionY * offset;
        adjusted = true;
      }
    }

    if (!adjusted) break;
  }

  return positionsByPair;
}

function separateProjectedBases(first: Point, second: Point): [Point, Point] {
  const minimumDistance = 26;
  const dx = second.x - first.x;
  const dy = second.y - first.y;
  const distance = Math.hypot(dx, dy);

  if (distance >= minimumDistance) return [first, second];

  const directionX = distance > 0.001 ? dx / distance : 1;
  const directionY = distance > 0.001 ? dy / distance : 0;
  const offset = (minimumDistance - distance) / 2;

  return [
    { ...first, x: first.x - directionX * offset, y: first.y - directionY * offset },
    { ...second, x: second.x + directionX * offset, y: second.y + directionY * offset },
  ];
}

function makeSegments(points: Point[], color: string) {
  return points.slice(1).map((point, index) => {
    const first = points[index]!;
    const depth = (first.depth + point.depth) / 2;
    return {
      first,
      second: point,
      color,
      depth,
      opacity: clamp(0.4 + ((depth + 1.1) / 2.2) * 0.55, 0.25, 1),
    };
  });
}

function BaseLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[10px] text-muted-foreground">
      {BASE_ORDER.map((base) => (
        <span key={base} className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ backgroundColor: BASE_COLORS[base] }} />
          <span className="font-mono text-foreground">{base}</span>
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-primary" />P · phosphate
      </span>
      <span className="inline-flex items-center gap-1.5">
        <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true">
          <polygon points={polygonPoints(5, 5, 4)} fill="var(--cyan)" />
        </svg>
        S · deoxyribose
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="w-4 border-t border-dashed border-cyan" />
        H-bonds · 2 A–T / 3 G–C
      </span>
    </div>
  );
}

function EmptyVisualization({ label }: { label: string }) {
  return (
    <div className="grid min-h-64 place-items-center px-4 text-center text-sm text-muted-foreground">
      <div>
        <Dna className="mx-auto mb-2 size-7 text-cyan/70" aria-hidden="true" />
        Generate a visualization to explore the {label}.
      </div>
    </div>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
