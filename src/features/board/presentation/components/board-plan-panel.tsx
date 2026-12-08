import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  FileDown,
  Loader2,
  Pin,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { apiClient } from "@/shared/api";
import type { BoardQuestion, LessonPlan } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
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
            data.rationale ? `AI Rationale: ${data.rationale}` : "",
            data.teachingNotes ?? "",
          ]
            .filter(Boolean)
            .join("\n\n"),
        });
        if (data.learningObjectives?.length) {
          setDraft((prev) => ({
            ...(prev ?? active),
            objectivesText: data.learningObjectives!.join("\n"),
          }));
        }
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
        "Could not fetch AI mastery suggestion right now. You can fill in the topic and teaching guide manually below.",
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
      <p style="white-space:pre-line">${g.conceptNotes || "—"}</p>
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
          ? "mx-auto w-full max-w-5xl space-y-6 px-6 py-6 pb-14"
          : "space-y-5 pb-8"
      }
    >
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="size-4 text-primary" />
            <h2 className="font-heading text-base font-bold text-foreground">
              Teacher Lesson Guide
            </h2>
            {plan.isCompleted ? (
              <Badge className="gap-1 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px]">
                <CheckCircle2 className="size-3" />
                Ready
              </Badge>
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Private to teachers — stays accessible in the side drawer while you
            teach.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            <span>AI Suggest Next Topic</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportPdf}
            className="h-8 gap-1.5 text-xs"
          >
            <FileDown className="size-3.5" />
            <span>Export PDF</span>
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
            <span>Save Guide</span>
          </Button>
        </div>
      </div>

      {aiMessage ? (
        <div className="rounded-xl border border-primary/25 bg-primary/8 px-4 py-2.5 text-xs text-foreground">
          {aiMessage}
        </div>
      ) : null}

      {/* Section 1: Topic & Curriculum Level */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Lesson Topic</Label>
          <Input
            value={active.guide.topicTitle}
            onChange={(e) => updateGuide({ topicTitle: e.target.value })}
            placeholder="e.g. Solving Linear Equations with Brackets"
            className="h-9 text-xs"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">
            Curriculum Level / Grade (Country-specific)
          </Label>
          <Input
            value={active.guide.curriculumLevel}
            onChange={(e) => updateGuide({ curriculumLevel: e.target.value })}
            placeholder="e.g. Year 8 (UK), Grade 8 (CA/US), JSS 2 (NG)"
            className="h-9 text-xs"
          />
        </div>
      </div>

      {/* Section 2: Teaching Guide & Concept Explanations */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium">
          1. Concept &amp; Teaching Guide (What to explain to the student)
        </Label>
        <Textarea
          rows={isWorkspace ? 5 : 4}
          value={active.guide.conceptNotes}
          onChange={(e) => updateGuide({ conceptNotes: e.target.value })}
          placeholder="Outline the key explanation steps, analogies, and common misconceptions to watch for..."
          className="text-xs leading-relaxed"
        />
      </div>

      {/* Section 3: Worked Examples + Solutions (1-Click Pin to Teach Board) */}
      <div className="space-y-3 rounded-xl border border-border/70 bg-muted/20 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-semibold text-foreground">
              2. Worked Examples &amp; Solutions
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Keep solutions hidden from students and pin any example straight
              onto the Teach board.
            </p>
          </div>
          <span className="text-[11px] text-muted-foreground">
            {active.guide.workedExamples.length} examples
          </span>
        </div>

        {active.guide.workedExamples.length > 0 ? (
          <div className="space-y-2.5">
            {active.guide.workedExamples.map((ex, idx) => {
              const showSol = Boolean(revealedSolutions[ex.id]);
              return (
                <div
                  key={ex.id}
                  className="rounded-lg border border-border/60 bg-background p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-foreground">
                      <span className="text-primary font-semibold mr-1.5">
                        Ex {idx + 1}.
                      </span>
                      {ex.prompt}
                    </p>
                    <div className="flex shrink-0 items-center gap-1">
                      {onPinToTeachBoard ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            onPinToTeachBoard(`Example ${idx + 1}: ${ex.prompt}`)
                          }
                          className="h-6 gap-1 px-2 text-[11px]"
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
                        className="size-6"
                      >
                        {showSol ? (
                          <EyeOff className="size-3" />
                        ) : (
                          <Eye className="size-3" />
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
                        className="size-6 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </div>
                  </div>
                  {showSol && ex.solution ? (
                    <div className="rounded-md bg-emerald-500/10 px-2.5 py-2 text-[11px] text-foreground whitespace-pre-line">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                        Solution:{" "}
                      </span>
                      {ex.solution}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}

        <div className="space-y-2 border-t border-border/50 pt-3">
          <Input
            value={newExamplePrompt}
            onChange={(e) => setNewExamplePrompt(e.target.value)}
            placeholder="Add a worked example question (e.g. Solve 3(x + 4) = 27)"
            className="h-8 text-xs bg-background"
          />
          <Textarea
            rows={2}
            value={newExampleSolution}
            onChange={(e) => setNewExampleSolution(e.target.value)}
            placeholder="Step-by-step teacher solution (private)..."
            className="text-xs bg-background"
          />
          <Button
            type="button"
            variant="secondary"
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
            }}
            className="h-7 gap-1 text-xs"
          >
            <Plus className="size-3" />
            Add Worked Example
          </Button>
        </div>
      </div>

      {/* Section 4 & 5: Classwork & Assignment Questions */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-foreground">
              3. Classwork Practice
            </h3>
            {onOpenQuestionPicker ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenQuestionPicker("classwork")}
                className="h-7 gap-1 text-[11px]"
              >
                <Plus className="size-3" />
                Attach Questions
              </Button>
            ) : null}
          </div>
          <Textarea
            rows={3}
            value={active.guide.classworkNotes}
            onChange={(e) => updateGuide({ classworkNotes: e.target.value })}
            placeholder="Notes for live classwork practice..."
            className="text-xs bg-background"
          />
          <p className="text-[11px] text-muted-foreground">
            {attachedQuestions.length} question
            {attachedQuestions.length === 1 ? "" : "s"} currently attached to
            this board.
          </p>
        </div>

        <div className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-foreground">
              4. Assignment / Homework
            </h3>
            {onOpenQuestionPicker ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenQuestionPicker("assignment")}
                className="h-7 gap-1 text-[11px]"
              >
                <Plus className="size-3" />
                Attach Questions
              </Button>
            ) : null}
          </div>
          <Textarea
            rows={3}
            value={active.guide.assignmentNotes}
            onChange={(e) => updateGuide({ assignmentNotes: e.target.value })}
            placeholder="Instructions and due date for take-home assignment..."
            className="text-xs bg-background"
          />
        </div>
      </div>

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
