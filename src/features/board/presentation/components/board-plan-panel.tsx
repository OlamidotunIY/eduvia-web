import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileDown,
  Loader2,
  Pencil,
  Pin,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { apiClient } from "@/shared/api";
import type { BoardQuestion, LessonPlan } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { StrandLessonGuidesList } from "@/features/curriculum/presentation/components/strand-lesson-guides-list";
import {
  RichTextContent,
  RichTextEditor,
} from "@/shared/ui/rich-text-editor";
import { Textarea } from "@/shared/ui/textarea";

export interface WorkedExampleItem {
  id: string;
  prompt: string;
  solution: string;
}

interface StructuredLessonGuide {
  version: 2;
  topicTitle: string;
  curriculumLevel: string;
  conceptNotes: string;
  workedExamples: WorkedExampleItem[];
  classworkNotes: string;
  assignmentNotes: string;
}

const GUIDE_PREFIX = "__EDUVIA_GUIDE_V2__:";

function parseGuideFromPlan(plan: LessonPlan): StructuredLessonGuide {
  const raw = plan.teachingNotes ?? "";
  if (raw.startsWith(GUIDE_PREFIX)) {
    try {
      const parsed = JSON.parse(
        raw.slice(GUIDE_PREFIX.length),
      ) as Partial<StructuredLessonGuide>;
      return {
        version: 2,
        topicTitle: parsed.topicTitle ?? plan.topicsCovered[0] ?? "",
        curriculumLevel: parsed.curriculumLevel ?? "",
        conceptNotes: parsed.conceptNotes ?? "",
        workedExamples: Array.isArray(parsed.workedExamples)
          ? parsed.workedExamples
          : [],
        classworkNotes: parsed.classworkNotes ?? "",
        assignmentNotes: parsed.assignmentNotes ?? plan.homeworkDescription ?? "",
      };
    } catch {
      // Fall through to legacy plain-text hydration
    }
  }
  return {
    version: 2,
    topicTitle: plan.topicsCovered[0] ?? "",
    curriculumLevel: "",
    conceptNotes: raw,
    workedExamples: [],
    classworkNotes: "",
    assignmentNotes: plan.homeworkDescription ?? "",
  };
}

function serializeGuide(guide: StructuredLessonGuide): string {
  return `${GUIDE_PREFIX}${JSON.stringify(guide)}`;
}

interface BoardPlanPanelProps {
  organizationId?: string;
  classroomId?: string;
  subjectName?: string | null;
  plan: LessonPlan;
  attachedQuestions: BoardQuestion[];
  canEdit: boolean;
  isSaving: boolean;
  isCompleting: boolean;
  variant?: "workspace" | "drawer";
  onSavePlan: (input: {
    learningObjectives: string[];
    topicsCovered: string[];
    teachingNotes: string | null;
    homeworkDescription: string | null;
  }) => void;
  onCompletePlan: () => void;
  onPinToTeachBoard?: (text: string) => void;
  onOpenQuestionPicker?: (targetMode: "classwork" | "assignment") => void;
}

export function BoardPlanDrawerContent({
  organizationId,
  classroomId,
  subjectName,
  plan,
  attachedQuestions,
  canEdit,
  isSaving,
  isCompleting,
  variant = "drawer",
  onSavePlan,
  onCompletePlan,
  onPinToTeachBoard,
  onOpenQuestionPicker,
}: BoardPlanPanelProps) {
  const planFingerprint = JSON.stringify([
    plan.learningObjectives,
    plan.topicsCovered,
    plan.teachingNotes,
    plan.homeworkDescription,
  ]);

  const [draft, setDraft] = useState<{
    fingerprint: string;
    guide: StructuredLessonGuide;
    objectivesText: string;
  } | null>(null);

  const [isEditingGuide, setIsEditingGuide] = useState(variant === "workspace");
  const [isAddingExample, setIsAddingExample] = useState(false);
  const [revealedSolutions, setRevealedSolutions] = useState<
    Record<string, boolean>
  >({});
  const [newExamplePrompt, setNewExamplePrompt] = useState("");
  const [newExampleSolution, setNewExampleSolution] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);

  const active =
    draft && draft.fingerprint === planFingerprint
      ? draft
      : {
          fingerprint: planFingerprint,
          guide: parseGuideFromPlan(plan),
          objectivesText: plan.learningObjectives.join("\n"),
        };

  const updateGuide = (patch: Partial<StructuredLessonGuide>) => {
    setDraft({
      ...active,
      guide: { ...active.guide, ...patch },
    });
  };

  const handleSave = () => {
    const objectives = active.objectivesText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const topics = active.guide.topicTitle.trim()
      ? [active.guide.topicTitle.trim()]
      : [];

    onSavePlan({
      learningObjectives: objectives,
      topicsCovered: topics,
      teachingNotes: serializeGuide(active.guide),
      homeworkDescription: active.guide.assignmentNotes.trim() || null,
    });
    if (variant === "drawer") {
      setIsEditingGuide(false);
    }
  };

  const handleAiSuggest = async () => {
    if (!organizationId || !classroomId) {
      setAiMessage(
        "Connect a classroom subject & curriculum to generate AI mastery-based suggestions.",
      );
      return;
    }
    setAiLoading(true);
    setAiMessage(null);
    try {
      const res = await apiClient.post<{
        suggestedTopic?: string;
        topic?: string;
        rationale?: string;
        learningObjectives?: string[];
        teachingNotes?: string;
      }>(`/orgs/${organizationId}/ai/lessons/next-suggestion`, {
        classroomId,
      });
      const data = res.data;
      const suggestedTopic = data.suggestedTopic ?? data.topic ?? "";
      if (suggestedTopic || data.teachingNotes) {
        updateGuide({
          topicTitle: suggestedTopic || active.guide.topicTitle,
          conceptNotes: [
            active.guide.conceptNotes,
            data.rationale ? `<p><strong>AI Rationale:</strong> ${data.rationale}</p>` : "",
            data.teachingNotes ? `<p>${data.teachingNotes}</p>` : "",
          ]
            .filter(Boolean)
            .join(""),
        });
        if (data.learningObjectives?.length) {
          setDraft((prev) => ({
            ...(prev ?? active),
            objectivesText: data.learningObjectives!.join("\n"),
          }));
        }
        setIsEditingGuide(true);
        setAiMessage(
          suggestedTopic
            ? `AI suggested next topic: "${suggestedTopic}" based on student mastery & curriculum.`
            : "AI lesson guide suggestions added below.",
        );
      } else {
        setAiMessage(
          "No prior mastery data found yet — run a diagnostic assessment in Lesson 1 so AI can map mastery gaps automatically.",
        );
      }
    } catch {
      setAiMessage(
        "Could not fetch AI mastery suggestion right now. You can compose your teaching guide below.",
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleExportPdf = () => {
    const win = window.open("", "_blank", "noopener,noreferrer");
    if (!win) return;
    const g = active.guide;
    const examplesHtml = g.workedExamples
      .map(
        (ex, i) =>
          `<div style="margin-bottom:14px;padding:12px;border:1px solid #e2e8f0;border-radius:8px;">
            <p style="margin:0 0 6px;font-weight:600;">Example ${i + 1}: ${ex.prompt}</p>
            <p style="margin:0;color:#334155;"><strong>Solution:</strong> ${ex.solution || "—"}</p>
          </div>`,
      )
      .join("");

    win.document.write(`<!doctype html><html><head><title>Teacher Lesson Guide — ${g.topicTitle || "Lesson"}</title>
      <style>body{font-family:system-ui,-apple-system,sans-serif;max-width:800px;margin:32px auto;padding:0 20px;color:#0f172a;line-height:1.6}h1{margin-bottom:4px}h2{margin-top:24px;border-bottom:1px solid #e2e8f0;padding-bottom:6px;font-size:16px}</style>
      </head><body>
      <h1>${g.topicTitle || "Teacher Lesson Guide"}</h1>
      <p style="color:#64748b;margin-top:0">${[subjectName, g.curriculumLevel].filter(Boolean).join(" · ")}</p>
      <h2>1. Concept &amp; Teaching Guide</h2>
      <div>${g.conceptNotes || "<p>—</p>"}</div>
      <h2>2. Worked Examples &amp; Solutions</h2>
      ${examplesHtml || "<p>No worked examples added.</p>"}
      <h2>3. Classwork</h2>
      <p style="white-space:pre-line">${g.classworkNotes || "Use attached board classwork questions."}</p>
      <h2>4. Assignment / Homework</h2>
      <p style="white-space:pre-line">${g.assignmentNotes || "Use attached board assignment questions."}</p>
      </body></html>`);
    win.document.close();
    win.print();
  };

  const isWorkspace = variant === "workspace";

  if (!canEdit) {
    return (
      <p className="py-6 text-sm text-muted-foreground">
        The Teacher Lesson Guide is private to instructors.
      </p>
    );
  }

  return (
    <div
      className={
        isWorkspace
          ? "mx-auto w-full max-w-4xl space-y-8 px-6 py-8 pb-16"
          : "space-y-6 pb-10"
      }
    >
      {/* Clean Document Header (Notion-style, not a form box) */}
      <div className="space-y-4 border-b border-border/60 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {subjectName ? (
              <Badge variant="secondary" className="text-[11px]">
                {subjectName}
              </Badge>
            ) : null}
            {isEditingGuide ? (
              <input
                type="text"
                value={active.guide.curriculumLevel}
                onChange={(e) =>
                  updateGuide({ curriculumLevel: e.target.value })
                }
                placeholder="Level (e.g. Year 8, Grade 8, JSS 2)"
                className="rounded-md border border-dashed border-border/80 bg-transparent px-2.5 py-0.5 text-xs text-muted-foreground focus:border-primary focus:text-foreground focus:outline-none"
              />
            ) : active.guide.curriculumLevel ? (
              <Badge variant="outline" className="text-[11px]">
                {active.guide.curriculumLevel}
              </Badge>
            ) : null}
            {plan.isCompleted ? (
              <Badge className="gap-1 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px]">
                <CheckCircle2 className="size-3" />
                Ready
              </Badge>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {!isWorkspace ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsEditingGuide((prev) => !prev)}
                className="h-8 gap-1.5 text-xs"
              >
                <Pencil className="size-3.5" />
                <span>{isEditingGuide ? "Preview" : "Edit"}</span>
              </Button>
            ) : null}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleAiSuggest()}
              disabled={aiLoading}
              className="h-8 gap-1.5 text-xs"
            >
              {aiLoading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Sparkles className="size-3.5 text-primary" />
              )}
              <span>AI Plan</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportPdf}
              className="h-8 gap-1.5 text-xs"
            >
              <FileDown className="size-3.5" />
              <span>PDF</span>
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={isSaving}
              className="h-8 gap-1.5 text-xs"
            >
              {isSaving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              <span>Save</span>
            </Button>
          </div>
        </div>

        {/* Borderless Document Title */}
        {isEditingGuide ? (
          <input
            type="text"
            value={active.guide.topicTitle}
            onChange={(e) => updateGuide({ topicTitle: e.target.value })}
            placeholder="Untitled Lesson Guide — click to add topic..."
            className="w-full bg-transparent font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
          />
        ) : (
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            {active.guide.topicTitle || "Untitled Lesson Guide"}
          </h1>
        )}
      </div>

      {aiMessage ? (
        <div className="rounded-xl border border-primary/25 bg-primary/8 px-4 py-2.5 text-xs text-foreground">
          {aiMessage}
        </div>
      ) : null}

      {/* Section 1: Rich Document Teaching Guide */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Concept &amp; Teaching Guide
        </h2>
        {isEditingGuide ? (
          <RichTextEditor
            value={active.guide.conceptNotes}
            onChange={(html) => updateGuide({ conceptNotes: html })}
            placeholder="Write your teaching explanation, step-by-step concept breakdown, analogies, and common misconceptions..."
            variant={isWorkspace ? "full" : "compact"}
            minHeightClassName={isWorkspace ? "min-h-[200px]" : "min-h-[140px]"}
          />
        ) : (
          <div className="rounded-xl border border-border/50 bg-muted/15 p-4">
            <RichTextContent
              content={active.guide.conceptNotes}
              fallback={
                <p className="text-xs italic text-muted-foreground">
                  No teaching notes written yet. Switch to Plan mode or click
                  Edit to draft your guide.
                </p>
              }
            />
          </div>
        )}
      </section>

      {/* Section 2: Worked Examples & Solutions (Clean Readable Cards + Toggleable Composer) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Worked Examples &amp; Solutions ({active.guide.workedExamples.length})
          </h2>
          {!isAddingExample ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsAddingExample(true)}
              className="h-7 gap-1 text-xs"
            >
              <Plus className="size-3" />
              Add Example
            </Button>
          ) : null}
        </div>

        {active.guide.workedExamples.length > 0 ? (
          <div className="space-y-2.5">
            {active.guide.workedExamples.map((ex, idx) => {
              const showSol = Boolean(revealedSolutions[ex.id]);
              return (
                <div
                  key={ex.id}
                  className="rounded-xl border border-border/60 bg-card p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-foreground leading-snug">
                      <span className="text-primary font-bold mr-2">
                        Example {idx + 1}
                      </span>
                      {ex.prompt}
                    </p>
                    <div className="flex shrink-0 items-center gap-1">
                      {onPinToTeachBoard ? (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            onPinToTeachBoard(`Example ${idx + 1}: ${ex.prompt}`)
                          }
                          className="h-7 gap-1 px-2.5 text-[11px]"
                        >
                          <Pin className="size-3" />
                          Pin to Board
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() =>
                          setRevealedSolutions((prev) => ({
                            ...prev,
                            [ex.id]: !prev[ex.id],
                          }))
                        }
                        title={showSol ? "Hide solution" : "Show solution"}
                        className="size-7"
                      >
                        {showSol ? (
                          <EyeOff className="size-3.5" />
                        ) : (
                          <Eye className="size-3.5" />
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() =>
                          updateGuide({
                            workedExamples: active.guide.workedExamples.filter(
                              (item) => item.id !== ex.id,
                            ),
                          })
                        }
                        className="size-7 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                  {showSol && ex.solution ? (
                    <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-3 py-2.5 text-xs text-foreground whitespace-pre-line">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                        Teacher Solution:{" "}
                      </span>
                      {ex.solution}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : !isAddingExample ? (
          <div className="rounded-xl border border-dashed border-border/70 px-4 py-6 text-center text-xs text-muted-foreground">
            No worked examples yet. Add examples with private solutions and pin
            them onto the board during class.
          </div>
        ) : null}

        {isAddingExample ? (
          <div className="rounded-xl border border-primary/35 bg-muted/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">
                New Worked Example
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => setIsAddingExample(false)}
                className="size-6"
              >
                <X className="size-3.5" />
              </Button>
            </div>
            <Input
              value={newExamplePrompt}
              onChange={(e) => setNewExamplePrompt(e.target.value)}
              placeholder="Example problem (e.g. Solve 3(x + 4) = 27)"
              className="h-9 text-xs bg-background"
            />
            <Textarea
              rows={3}
              value={newExampleSolution}
              onChange={(e) => setNewExampleSolution(e.target.value)}
              placeholder="Step-by-step private solution..."
              className="text-xs bg-background"
            />
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs"
                onClick={() => setIsAddingExample(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!newExamplePrompt.trim()}
                onClick={() => {
                  updateGuide({
                    workedExamples: [
                      ...active.guide.workedExamples,
                      {
                        id: crypto.randomUUID(),
                        prompt: newExamplePrompt.trim(),
                        solution: newExampleSolution.trim(),
                      },
                    ],
                  });
                  setNewExamplePrompt("");
                  setNewExampleSolution("");
                  setIsAddingExample(false);
                }}
                className="h-7 gap-1 text-xs"
              >
                <Plus className="size-3" />
                Add Example
              </Button>
            </div>
          </div>
        ) : null}
      </section>

      {/* Section 3 & 4: Classwork & Assignment (Single column in drawer, 2 columns in full Plan workspace) */}
      <section
        className={
          isWorkspace ? "grid grid-cols-1 gap-5 md:grid-cols-2" : "space-y-4"
        }
      >
        <div className="rounded-xl border border-border/60 bg-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Classwork Practice
            </h3>
            {onOpenQuestionPicker ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenQuestionPicker("classwork")}
                className="h-7 gap-1 text-xs"
              >
                <Plus className="size-3" />
                Question Bank
              </Button>
            ) : null}
          </div>
          {isEditingGuide ? (
            <Textarea
              rows={2}
              value={active.guide.classworkNotes}
              onChange={(e) => updateGuide({ classworkNotes: e.target.value })}
              placeholder="Live classwork instructions..."
              className="text-xs bg-background"
            />
          ) : active.guide.classworkNotes ? (
            <p className="whitespace-pre-line text-xs text-foreground/90">
              {active.guide.classworkNotes}
            </p>
          ) : null}
          <p className="text-[11px] text-muted-foreground">
            {attachedQuestions.length} question
            {attachedQuestions.length === 1 ? "" : "s"} attached to this board.
          </p>
        </div>

        <div className="rounded-xl border border-border/60 bg-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Assignment / Homework
            </h3>
            {onOpenQuestionPicker ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenQuestionPicker("assignment")}
                className="h-7 gap-1 text-xs"
              >
                <Plus className="size-3" />
                Question Bank
              </Button>
            ) : null}
          </div>
          {isEditingGuide ? (
            <Textarea
              rows={2}
              value={active.guide.assignmentNotes}
              onChange={(e) => updateGuide({ assignmentNotes: e.target.value })}
              placeholder="Take-home assignment instructions..."
              className="text-xs bg-background"
            />
          ) : active.guide.assignmentNotes ? (
            <p className="whitespace-pre-line text-xs text-foreground/90">
              {active.guide.assignmentNotes}
            </p>
          ) : (
            <p className="text-xs italic text-muted-foreground">
              No homework instructions added yet.
            </p>
          )}
        </div>
      </section>

      <StrandLessonGuidesList strandNodeIds={plan.topicsCovered} />

      {!plan.isCompleted ? (
        <div className="flex items-center justify-end pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isCompleting}
            onClick={onCompletePlan}
            className="gap-1.5 text-xs"
          >
            <CheckCircle2 className="size-3.5 text-emerald-600" />
            Mark Lesson Guide Ready
          </Button>
        </div>
      ) : null}
    </div>
  );
}
