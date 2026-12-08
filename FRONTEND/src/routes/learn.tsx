import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Database,
  Dna,
  FlaskConical,
  GraduationCap,
  Lightbulb,
  Microscope,
  RotateCcw,
  Target,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/AppShell";
import { ScientificDiagram } from "@/components/learning/ScientificDiagram";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  EXAM_QUESTIONS,
  LEARNING_CATEGORIES,
  LEARNING_TOPICS,
  VIVA_QUESTIONS,
  type ExamQuestion,
  type LearningCategory,
  type LearningTopic,
  type VivaQuestion,
} from "@/lib/learning-center-content";

export const Route = createFileRoute("/learn")({
  head: () => ({
    meta: [
      { title: "Learning Center — BioSeq-Mini" },
      {
        name: "description",
        content:
          "Study molecular biology, genetics, biotechnology and bioinformatics with interactive lessons and quizzes.",
      },
      { property: "og:title", content: "Learning Center — BioSeq-Mini" },
      {
        property: "og:description",
        content: "Interactive biotechnology lessons, quizzes, exam answers and viva practice.",
      },
    ],
  }),
  component: Learn,
});

type LearningSection = "library" | "exam" | "viva";
type CategoryFilter = LearningCategory | "All topics" | "All categories";
type QuizResult = { bestCorrect: number; total: number; attempts: number };
type VivaReview = "confident" | "review";
type LearningProgress = {
  completedTopics: string[];
  quizResults: Record<string, QuizResult>;
  vivaReviews: Record<string, VivaReview>;
};

const STORAGE_KEY = "bioseq-mini-learning-progress-v1";
const EMPTY_PROGRESS: LearningProgress = {
  completedTopics: [],
  quizResults: {},
  vivaReviews: {},
};
const CATEGORY_ICONS: Record<LearningCategory, LucideIcon> = {
  "Molecular Biology": Dna,
  Genetics: Microscope,
  Biotechnology: FlaskConical,
  Bioinformatics: Database,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseLearningProgress(serialized: string): LearningProgress {
  const parsed: unknown = JSON.parse(serialized);
  if (!isRecord(parsed)) throw new Error("Invalid learning progress format");
  const completedTopicValues = parsed["completedTopics"];
  const quizResultValues = parsed["quizResults"];
  const vivaReviewValues = parsed["vivaReviews"];
  if (
    !Array.isArray(completedTopicValues) ||
    !isRecord(quizResultValues) ||
    !isRecord(vivaReviewValues)
  ) {
    throw new Error("Invalid learning progress format");
  }

  const topicIds = new Set(LEARNING_TOPICS.map((topic) => topic.id));
  const vivaIds = new Set(VIVA_QUESTIONS.map((question) => question.id));
  const completedTopics = Array.from(
    new Set(
      completedTopicValues.filter((id): id is string => typeof id === "string" && topicIds.has(id)),
    ),
  );
  const quizResults: LearningProgress["quizResults"] = {};
  const vivaReviews: LearningProgress["vivaReviews"] = {};

  for (const [topicId, result] of Object.entries(quizResultValues)) {
    const topic = LEARNING_TOPICS.find((entry) => entry.id === topicId);
    if (!topic) continue;
    if (!isRecord(result)) {
      throw new Error("Invalid saved quiz result");
    }
    const bestCorrect = result["bestCorrect"];
    const total = result["total"];
    const attempts = result["attempts"];
    if (
      typeof bestCorrect !== "number" ||
      typeof total !== "number" ||
      typeof attempts !== "number" ||
      !Number.isInteger(bestCorrect) ||
      !Number.isInteger(total) ||
      !Number.isInteger(attempts) ||
      bestCorrect < 0 ||
      total !== topic.quiz.length ||
      bestCorrect > total ||
      attempts < 1
    ) {
      throw new Error("Invalid saved quiz result");
    }
    quizResults[topicId] = {
      bestCorrect,
      total,
      attempts,
    };
  }

  for (const [questionId, review] of Object.entries(vivaReviewValues)) {
    if (!vivaIds.has(questionId)) continue;
    if (review !== "confident" && review !== "review") {
      throw new Error("Invalid saved viva review");
    }
    vivaReviews[questionId] = review;
  }

  return { completedTopics, quizResults, vivaReviews };
}

function Learn() {
  const [activeSection, setActiveSection] = useState<LearningSection>("library");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("All topics");
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [progress, setProgress] = useState<LearningProgress>(EMPTY_PROGRESS);
  const [progressReady, setProgressReady] = useState(false);
  const [canPersistProgress, setCanPersistProgress] = useState(false);
  const [progressNotice, setProgressNotice] = useState("");

  useEffect(() => {
    let canPersist = true;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) setProgress(parseLearningProgress(saved));
    } catch {
      canPersist = false;
      setProgressNotice(
        "Saved progress could not be read. Changes in this visit will not overwrite it.",
      );
    }
    setCanPersistProgress(canPersist);
    setProgressReady(true);
  }, []);

  useEffect(() => {
    if (!progressReady || !canPersistProgress) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      setCanPersistProgress(false);
      setProgressNotice("Browser storage is unavailable; learning progress cannot be saved.");
    }
  }, [canPersistProgress, progress, progressReady]);

  const selectedTopic = LEARNING_TOPICS.find((topic) => topic.id === selectedTopicId) ?? null;
  const quizSummary = useMemo(() => {
    const results = Object.values(progress.quizResults);
    const bestCorrect = results.reduce((sum, result) => sum + result.bestCorrect, 0);
    const total = results.reduce((sum, result) => sum + result.total, 0);
    return {
      accuracy: total === 0 ? 0 : Math.round((bestCorrect / total) * 100),
      topicsAttempted: results.length,
      attempts: results.reduce((sum, result) => sum + result.attempts, 0),
    };
  }, [progress.quizResults]);

  function markTopicComplete(topicId: string) {
    if (progress.completedTopics.includes(topicId)) return;
    setProgress((current) => ({
      ...current,
      completedTopics: [...current.completedTopics, topicId],
    }));
    toast.success("Topic completed", { description: "Your learning progress has been saved." });
  }

  function saveQuizResult(topicId: string, correct: number, total: number) {
    setProgress((current) => {
      const previous = current.quizResults[topicId];
      return {
        ...current,
        quizResults: {
          ...current.quizResults,
          [topicId]: {
            bestCorrect: Math.max(previous?.bestCorrect ?? 0, correct),
            total,
            attempts: (previous?.attempts ?? 0) + 1,
          },
        },
      };
    });
    toast.success("Quiz result saved", { description: `${correct} of ${total} correct.` });
  }

  function saveVivaReview(questionId: string, review: VivaReview) {
    setProgress((current) => ({
      ...current,
      vivaReviews: { ...current.vivaReviews, [questionId]: review },
    }));
    toast.success(review === "confident" ? "Marked confident" : "Added to review");
  }

  function selectSection(value: string) {
    if (value === "library" || value === "exam" || value === "viva") {
      setActiveSection(value);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 05 · Learn"
        title="Learning Center"
        description="Build biotechnology foundations with focused lessons, retrieval practice and exam-ready answers."
      />

      <LearningProgressPanel
        progress={progress}
        quizSummary={quizSummary}
        progressNotice={progressNotice}
      />

      <Tabs value={activeSection} onValueChange={selectSection}>
        <TabsList className="grid h-auto w-full grid-cols-3 gap-1 bg-card/70 p-1 sm:w-fit">
          <TabsTrigger value="library" className="gap-2 px-2 py-2 text-xs sm:px-4 sm:text-sm">
            <BookOpen aria-hidden="true" className="size-4" />
            Learn
          </TabsTrigger>
          <TabsTrigger value="exam" className="gap-2 px-2 py-2 text-xs sm:px-4 sm:text-sm">
            <GraduationCap aria-hidden="true" className="size-4" />
            Exam prep
          </TabsTrigger>
          <TabsTrigger value="viva" className="gap-2 px-2 py-2 text-xs sm:px-4 sm:text-sm">
            <Microscope aria-hidden="true" className="size-4" />
            Viva practice
          </TabsTrigger>
        </TabsList>

        <TabsContent value="library" className="mt-5">
          {selectedTopic ? (
            <TopicPage
              key={selectedTopic.id}
              topic={selectedTopic}
              completed={progress.completedTopics.includes(selectedTopic.id)}
              quizResult={progress.quizResults[selectedTopic.id]}
              onBack={() => setSelectedTopicId(null)}
              onComplete={() => markTopicComplete(selectedTopic.id)}
              onQuizComplete={(correct, total) => saveQuizResult(selectedTopic.id, correct, total)}
            />
          ) : (
            <TopicLibrary
              categoryFilter={categoryFilter}
              completedTopics={progress.completedTopics}
              onCategoryChange={setCategoryFilter}
              onTopicSelect={setSelectedTopicId}
            />
          )}
        </TabsContent>

        <TabsContent value="exam" className="mt-5">
          <ExamPreparation />
        </TabsContent>

        <TabsContent value="viva" className="mt-5">
          <VivaPractice progress={progress} onReview={saveVivaReview} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function LearningProgressPanel({
  progress,
  quizSummary,
  progressNotice,
}: {
  progress: LearningProgress;
  quizSummary: { accuracy: number; topicsAttempted: number; attempts: number };
  progressNotice: string;
}) {
  const completion = Math.round((progress.completedTopics.length / LEARNING_TOPICS.length) * 100);
  const reviewedViva = Object.keys(progress.vivaReviews).length;

  return (
    <section className="panel space-y-4 p-5 md:p-6" aria-label="Learning progress tracker">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cyan/80">
            Your study dashboard
          </p>
          <h2 className="mt-1 text-lg font-semibold">Learning progress</h2>
        </div>
        <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 font-mono text-xs text-primary">
          {completion}% complete
        </span>
      </div>
      <Progress value={completion} aria-label="Topic completion progress" />
      <div className="grid gap-3 sm:grid-cols-3">
        <ProgressMetric
          icon={CheckCircle2}
          label="Topics completed"
          value={`${progress.completedTopics.length} / ${LEARNING_TOPICS.length}`}
        />
        <ProgressMetric
          icon={Target}
          label="Best quiz accuracy"
          value={quizSummary.topicsAttempted ? `${quizSummary.accuracy}%` : "Not attempted"}
          detail={
            quizSummary.topicsAttempted
              ? `${quizSummary.topicsAttempted} topics · ${quizSummary.attempts} attempts`
              : "Complete a topic quiz to begin"
          }
        />
        <ProgressMetric
          icon={Lightbulb}
          label="Viva self-checks"
          value={`${reviewedViva} / ${VIVA_QUESTIONS.length}`}
          detail="Questions marked confident or for review"
        />
      </div>
      {progressNotice && (
        <p
          role="status"
          className="rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-xs text-amber-100"
        >
          {progressNotice}
        </p>
      )}
    </section>
  );
}

function ProgressMetric({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-background/35 p-3">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
        <Icon aria-hidden="true" className="size-3.5 text-cyan" />
        {label}
      </div>
      <p className="mt-2 text-base font-semibold">{value}</p>
      {detail && <p className="mt-1 text-[10px] text-muted-foreground">{detail}</p>}
    </div>
  );
}

function TopicLibrary({
  categoryFilter,
  completedTopics,
  onCategoryChange,
  onTopicSelect,
}: {
  categoryFilter: CategoryFilter;
  completedTopics: string[];
  onCategoryChange: (category: CategoryFilter) => void;
  onTopicSelect: (topicId: string) => void;
}) {
  const categories: CategoryFilter[] = ["All topics", ...LEARNING_CATEGORIES];
  const topics = LEARNING_TOPICS.filter(
    (topic) => categoryFilter === "All topics" || topic.category === categoryFilter,
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Explore the curriculum</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose a discipline, then open a topic for a guided lesson and quiz.
          </p>
        </div>
        <span className="font-mono text-xs text-muted-foreground">{topics.length} topics</span>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter learning categories">
        {categories.map((category) => {
          const count =
            category === "All topics"
              ? LEARNING_TOPICS.length
              : LEARNING_TOPICS.filter((topic) => topic.category === category).length;
          const selected = categoryFilter === category;
          return (
            <button
              key={category}
              type="button"
              aria-pressed={selected}
              onClick={() => onCategoryChange(category)}
              className={`rounded-full border px-3 py-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                selected
                  ? "border-cyan/40 bg-cyan/10 text-cyan"
                  : "border-border bg-card/50 text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              {category}
              <span className="ml-1.5 font-mono opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {topics.map((topic, index) => (
          <TopicCard
            key={topic.id}
            topic={topic}
            completed={completedTopics.includes(topic.id)}
            index={index}
            onClick={() => onTopicSelect(topic.id)}
          />
        ))}
      </div>
    </div>
  );
}

function TopicCard({
  topic,
  completed,
  index,
  onClick,
}: {
  topic: LearningTopic;
  completed: boolean;
  index: number;
  onClick: () => void;
}) {
  const Icon = CATEGORY_ICONS[topic.category];
  return (
    <button
      type="button"
      onClick={onClick}
      className="panel group flex h-full flex-col rounded-xl p-5 text-left transition-all hover:-translate-y-0.5 hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none animate-fade-up"
      style={{ animationDelay: `${index * 35}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="grid size-10 place-items-center rounded-xl border border-cyan/20 bg-cyan/10 text-cyan">
          <Icon aria-hidden="true" className="size-5" />
        </span>
        {completed ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-1 text-[10px] text-emerald-200">
            <Check aria-hidden="true" className="size-3" />
            Complete
          </span>
        ) : (
          <span className="rounded-full border border-border/70 px-2 py-1 text-[10px] text-muted-foreground">
            {topic.level}
          </span>
        )}
      </div>
      <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.13em] text-cyan/80">
        {topic.category}
      </p>
      <h3 className="mt-1.5 text-base font-semibold tracking-tight">{topic.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{topic.summary}</p>
      <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Clock aria-hidden="true" className="size-3.5" />
          {topic.minutes} min
          <span className="px-0.5">·</span>
          {topic.quiz.length} question quiz
        </span>
        <ArrowRight
          aria-hidden="true"
          className="size-4 transition-transform group-hover:translate-x-1 group-hover:text-primary"
        />
      </div>
    </button>
  );
}

function TopicPage({
  topic,
  completed,
  quizResult,
  onBack,
  onComplete,
  onQuizComplete,
}: {
  topic: LearningTopic;
  completed: boolean;
  quizResult: QuizResult | undefined;
  onBack: () => void;
  onComplete: () => void;
  onQuizComplete: (correct: number, total: number) => void;
}) {
  const Icon = CATEGORY_ICONS[topic.category];
  return (
    <div className="space-y-5 animate-fade-up">
      <Button type="button" variant="ghost" size="sm" onClick={onBack} className="-ml-2">
        <ArrowLeft aria-hidden="true" />
        Back to topics
      </Button>

      <article className="panel space-y-6 rounded-xl p-5 md:p-7">
        <header className="max-w-4xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/20 bg-cyan/10 px-2.5 py-1 text-[10px] text-cyan">
              <Icon aria-hidden="true" className="size-3.5" />
              {topic.category}
            </span>
            <span className="rounded-full border border-border/70 px-2.5 py-1 text-[10px] text-muted-foreground">
              {topic.level}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
              <Clock aria-hidden="true" className="size-3.5" />
              {topic.minutes} min
            </span>
          </div>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight md:text-3xl">{topic.title}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            {topic.summary}
          </p>
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-primary/15 bg-primary/5 p-3 text-sm">
            <Target aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-cyan" />
            <p>
              <span className="font-medium">Learning objective: </span>
              <span className="text-muted-foreground">{topic.objective}</span>
            </p>
          </div>
        </header>

        <ScientificDiagram diagram={topic.diagram} title={topic.title} />

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,0.65fr)]">
          <div className="space-y-5">
            {topic.sections.map((section, index) => (
              <section key={section.heading}>
                <h3 className="flex items-center gap-2 font-semibold">
                  <span className="font-mono text-xs text-cyan/80">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {section.heading}
                </h3>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">{section.body}</p>
              </section>
            ))}
            <aside className="rounded-xl border border-violet-300/15 bg-violet-300/5 p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-violet-100">
                <Lightbulb aria-hidden="true" className="size-4 text-violet-200" />
                {topic.example.heading}
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{topic.example.body}</p>
            </aside>
          </div>

          <aside className="h-fit rounded-xl border border-border/70 bg-background/35 p-4">
            <h3 className="font-semibold">Key points</h3>
            <ul className="mt-3 space-y-3">
              {topic.keyPoints.map((point) => (
                <li
                  key={point}
                  className="flex gap-2 text-sm leading-relaxed text-muted-foreground"
                >
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-cyan" />
                  {point}
                </li>
              ))}
            </ul>
            <Button
              type="button"
              className="mt-5 w-full"
              variant={completed ? "secondary" : "default"}
              disabled={completed}
              onClick={onComplete}
            >
              <Check aria-hidden="true" />
              {completed ? "Topic completed" : "Mark topic complete"}
            </Button>
          </aside>
        </div>
      </article>

      <TopicQuiz topic={topic} previousResult={quizResult} onComplete={onQuizComplete} />
    </div>
  );
}

function TopicQuiz({
  topic,
  previousResult,
  onComplete,
}: {
  topic: LearningTopic;
  previousResult: QuizResult | undefined;
  onComplete: (correct: number, total: number) => void;
}) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => topic.quiz.map(() => null));
  const [saved, setSaved] = useState(false);
  const answeredCount = answers.filter((answer) => answer !== null).length;
  const correctCount = topic.quiz.reduce(
    (score, question, index) => score + (answers[index] === question.answer ? 1 : 0),
    0,
  );
  const allAnswered = answeredCount === topic.quiz.length;

  function chooseAnswer(questionIndex: number, optionIndex: number) {
    if (saved) return;
    setAnswers((current) => {
      const next = [...current];
      next[questionIndex] = optionIndex;
      return next;
    });
  }

  function saveResult() {
    if (!allAnswered || saved) return;
    onComplete(correctCount, topic.quiz.length);
    setSaved(true);
  }

  function resetQuiz() {
    setAnswers(topic.quiz.map(() => null));
    setSaved(false);
  }

  return (
    <section className="panel space-y-5 rounded-xl p-5 md:p-6" aria-label={`${topic.title} quiz`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-cyan/80">
            Retrieval practice
          </p>
          <h2 className="mt-1 text-xl font-semibold">Quick knowledge check</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Choose an answer for instant feedback; finish all questions to save your result.
          </p>
        </div>
        {previousResult && (
          <span className="rounded-full border border-border/70 px-3 py-1.5 text-xs text-muted-foreground">
            Best {previousResult.bestCorrect}/{previousResult.total} · {previousResult.attempts}{" "}
            {previousResult.attempts === 1 ? "attempt" : "attempts"}
          </span>
        )}
      </div>

      <div className="space-y-4">
        {topic.quiz.map((question, questionIndex) => {
          const selected = answers[questionIndex];
          const hasFeedback = selected !== null;
          const isCorrect = selected === question.answer;
          return (
            <div
              key={question.question}
              className="rounded-xl border border-border/70 bg-background/30 p-4"
            >
              <p className="text-sm font-medium leading-relaxed">
                <span className="mr-2 font-mono text-cyan/80">
                  {String(questionIndex + 1).padStart(2, "0")}
                </span>{" "}
                {question.question}
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {question.options.map((option, optionIndex) => {
                  const isSelected = selected === optionIndex;
                  const isAnswer = question.answer === optionIndex;
                  const style =
                    hasFeedback && isAnswer
                      ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-100"
                      : isSelected && !isCorrect
                        ? "border-rose-400/50 bg-rose-400/10 text-rose-100"
                        : "border-border/70 bg-card/40 text-muted-foreground hover:border-primary/40 hover:text-foreground";
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={isSelected}
                      disabled={saved}
                      onClick={() => chooseAnswer(questionIndex, optionIndex)}
                      className={`rounded-lg border px-3 py-2.5 text-left text-xs leading-relaxed transition-colors disabled:cursor-default ${style}`}
                    >
                      <span className="mr-2 font-mono opacity-60">
                        {String.fromCharCode(65 + optionIndex)}.
                      </span>{" "}
                      {option}
                    </button>
                  );
                })}
              </div>
              {hasFeedback && (
                <p
                  role="status"
                  aria-live="polite"
                  className={`mt-3 rounded-lg px-3 py-2 text-xs leading-relaxed ${
                    isCorrect
                      ? "bg-emerald-400/5 text-emerald-100"
                      : "bg-amber-400/5 text-amber-100"
                  }`}
                >
                  <span className="font-semibold">{isCorrect ? "Correct. " : "Review this. "}</span>
                  {question.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs text-muted-foreground" aria-live="polite">
          {saved
            ? `Saved result: ${correctCount} / ${topic.quiz.length}`
            : `${answeredCount} / ${topic.quiz.length} answered`}
        </p>
        {saved ? (
          <Button type="button" variant="outline" onClick={resetQuiz}>
            <RotateCcw aria-hidden="true" />
            Try again
          </Button>
        ) : (
          <Button type="button" disabled={!allAnswered} onClick={saveResult}>
            Save quiz result
            <ArrowRight aria-hidden="true" />
          </Button>
        )}
      </div>
    </section>
  );
}

function ExamPreparation() {
  const [category, setCategory] = useState<CategoryFilter>("All categories");
  const [marks, setMarks] = useState<0 | 2 | 5 | 6>(0);
  const filteredQuestions = EXAM_QUESTIONS.filter(
    (question) =>
      (category === "All categories" || question.category === category) &&
      (marks === 0 || question.marks === marks),
  );

  return (
    <section className="space-y-5" aria-label="Exam preparation questions and answers">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-cyan/80">
            Structured revision
          </p>
          <h2 className="mt-1 text-xl font-semibold">Exam preparation</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Practice important short and long answers. Expand each item for a mark-oriented answer
            outline.
          </p>
        </div>
        <span className="font-mono text-xs text-muted-foreground">
          {filteredQuestions.length} questions
        </span>
      </div>

      <div className="space-y-3">
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter exam question category"
        >
          {(["All categories", ...LEARNING_CATEGORIES] as CategoryFilter[]).map((value) => (
            <FilterChip
              key={value}
              selected={category === value}
              onClick={() => setCategory(value)}
            >
              {value}
            </FilterChip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by marks">
          {([0, 2, 5, 6] as const).map((value) => (
            <FilterChip key={value} selected={marks === value} onClick={() => setMarks(value)}>
              {value === 0 ? "All marks" : `${value} marks`}
            </FilterChip>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filteredQuestions.map((question) => (
          <ExamQuestionCard key={question.id} question={question} />
        ))}
      </div>
    </section>
  );
}

function FilterChip({
  children,
  selected,
  onClick,
}: {
  children: React.ReactNode;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`rounded-full border px-3 py-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        selected
          ? "border-cyan/40 bg-cyan/10 text-cyan"
          : "border-border bg-card/50 text-muted-foreground hover:border-primary/40 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function ExamQuestionCard({ question }: { question: ExamQuestion }) {
  return (
    <details className="panel group rounded-xl p-4 open:border-primary/30">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="mb-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-[10px] text-primary">
              {question.marks} marks
            </span>
            <span className="text-[10px] text-muted-foreground">{question.category}</span>
          </span>
          <span className="block text-sm font-medium leading-relaxed">{question.question}</span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="mt-4 border-t border-border/60 pt-4">
        <p className="mb-2 text-xs font-medium text-cyan">Answer outline</p>
        <ol className="space-y-2">
          {question.answer.map((point) => (
            <li key={point} className="flex gap-2 text-sm leading-relaxed text-muted-foreground">
              <span className="font-mono text-[10px] text-cyan/80">•</span>
              {point}
            </li>
          ))}
        </ol>
      </div>
    </details>
  );
}

function VivaPractice({
  progress,
  onReview,
}: {
  progress: LearningProgress;
  onReview: (questionId: string, review: VivaReview) => void;
}) {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [response, setResponse] = useState("");
  const [checked, setChecked] = useState(false);
  const question = VIVA_QUESTIONS[questionIndex]!;
  const normalizedResponse = normalizeAnswer(response);
  const matchedConcepts = checked
    ? question.concepts.filter((concept) =>
        concept.acceptedTerms.some((term) => normalizedResponse.includes(normalizeAnswer(term))),
      )
    : [];
  const currentReview = progress.vivaReviews[question.id];

  function moveToQuestion(nextIndex: number) {
    setQuestionIndex(nextIndex);
    setResponse("");
    setChecked(false);
  }

  return (
    <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]" aria-label="Viva practice">
      <div className="panel space-y-5 rounded-xl p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-cyan/80">
              Speak it through
            </p>
            <h2 className="mt-1 text-xl font-semibold">Biotechnology viva practice</h2>
          </div>
          <span className="rounded-full border border-border/70 px-3 py-1.5 font-mono text-xs text-muted-foreground">
            Question {questionIndex + 1} of {VIVA_QUESTIONS.length}
          </span>
        </div>

        <div className="rounded-xl border border-border/70 bg-background/35 p-4 md:p-5">
          <span className="rounded-full border border-cyan/20 bg-cyan/10 px-2.5 py-1 text-[10px] text-cyan">
            {question.category}
          </span>
          <h3 className="mt-4 text-lg font-semibold leading-relaxed">{question.question}</h3>
          <label
            htmlFor="viva-response"
            className="mt-4 block text-xs font-medium text-muted-foreground"
          >
            Draft your response before checking the key concepts
          </label>
          <textarea
            id="viva-response"
            value={response}
            onChange={(event) => {
              setResponse(event.target.value);
              setChecked(false);
            }}
            placeholder="Type a short explanation in your own words…"
            rows={4}
            className="mt-2 w-full resize-y rounded-lg border border-border bg-background/70 p-3 text-sm leading-relaxed outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-cyan/50 focus:ring-2 focus:ring-cyan/15"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[10px] text-muted-foreground">
              Feedback checks key terms as a revision aid; valid synonyms may not be detected.
            </p>
            <Button type="button" disabled={!response.trim()} onClick={() => setChecked(true)}>
              Check key concepts
            </Button>
          </div>
        </div>

        {checked && (
          <div className="space-y-4" aria-live="polite">
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
              <p className="text-sm font-semibold">
                Key concept coverage: {matchedConcepts.length} / {question.concepts.length}
              </p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {question.concepts.map((concept, index) => {
                  const included = matchedConcepts.includes(concept);
                  return (
                    <li
                      key={concept.label}
                      className={`flex items-center gap-2 text-xs ${
                        included ? "text-emerald-100" : "text-muted-foreground"
                      }`}
                    >
                      {included ? (
                        <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
                      ) : (
                        <span className="grid size-4 shrink-0 place-items-center rounded-full border border-border text-[9px]">
                          {index + 1}
                        </span>
                      )}
                      {concept.label}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                {matchedConcepts.length === question.concepts.length
                  ? "You covered the listed concepts. Compare the structure with the model answer."
                  : "Review the concepts not detected, then compare your explanation with the model answer."}
              </p>
            </div>
            <div className="rounded-xl border border-violet-300/15 bg-violet-300/5 p-4">
              <h3 className="text-sm font-semibold text-violet-100">Model answer</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {question.modelAnswer}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs text-muted-foreground">How confident are you?</span>
              <Button
                type="button"
                size="sm"
                variant={currentReview === "confident" ? "default" : "outline"}
                onClick={() => onReview(question.id, "confident")}
              >
                <Check aria-hidden="true" />
                Confident
              </Button>
              <Button
                type="button"
                size="sm"
                variant={currentReview === "review" ? "secondary" : "outline"}
                onClick={() => onReview(question.id, "review")}
              >
                Review again
              </Button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-border/60 pt-4">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={questionIndex === 0}
            onClick={() => moveToQuestion(questionIndex - 1)}
          >
            <ChevronLeft aria-hidden="true" />
            Previous
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={questionIndex === VIVA_QUESTIONS.length - 1}
            onClick={() => moveToQuestion(questionIndex + 1)}
          >
            Next
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      </div>

      <aside className="panel h-fit space-y-4 rounded-xl p-5">
        <div className="flex items-center gap-2">
          <Trophy aria-hidden="true" className="size-4 text-cyan" />
          <h3 className="font-semibold">Viva checklist</h3>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Answer aloud or in writing, compare the key ideas, then mark each response for review.
        </p>
        <div className="space-y-2">
          {VIVA_QUESTIONS.map((item, index) => {
            const review = progress.vivaReviews[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => moveToQuestion(index)}
                className={`flex w-full items-start gap-2 rounded-lg border p-2.5 text-left text-xs transition-colors ${
                  index === questionIndex
                    ? "border-cyan/30 bg-cyan/5"
                    : "border-border/60 bg-background/25 hover:border-primary/30"
                }`}
              >
                {review === "confident" ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 size-3.5 shrink-0 text-emerald-300"
                  />
                ) : review === "review" ? (
                  <RotateCcw
                    aria-hidden="true"
                    className="mt-0.5 size-3.5 shrink-0 text-amber-200"
                  />
                ) : (
                  <span className="mt-0.5 grid size-3.5 shrink-0 place-items-center rounded-full border border-border text-[8px]">
                    {index + 1}
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block font-medium leading-relaxed">{item.question}</span>
                  <span className="mt-1 block text-[10px] text-muted-foreground">
                    {review === "confident"
                      ? "Confident"
                      : review === "review"
                        ? "Review again"
                        : item.category}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </aside>
    </section>
  );
}

function normalizeAnswer(value: string) {
  return value.toLocaleLowerCase().replace(/[–—−]/g, "-").replace(/\s+/g, " ").trim();
}
