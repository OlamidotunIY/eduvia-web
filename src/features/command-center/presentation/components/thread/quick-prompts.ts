import type { CommandMode, EduviaRole } from "@/shared/domain";

export interface QuickCommandPrompt {
  id: string;
  title: string;
  description: string;
  prompt: string;
  mode: CommandMode;
  roles?: EduviaRole[];
}

const QUICK_PROMPTS: QuickCommandPrompt[] = [
  {
    id: "qp-lesson-pack",
    title: "Prepare Thursday's Quadratics lesson & board deck",
    description:
      "Build a 45-minute pacing plan, select 5 graduated problems, and attach them to the Learning Board.",
    prompt:
      "Prepare Thursday's SS2A Quadratics lesson: create a 45-minute plan, pull 5 medium-difficulty practice problems from the bank, and queue them for the Learning Board.",
    mode: "orchestrate",
    roles: ["teacher", "admin"],
  },
  {
    id: "qp-reports-digest",
    title: "Audit weekly lesson reports & draft parent updates",
    description:
      "Scan completed sessions, flag repeated mastery gaps, and prepare short parent check-in notes.",
    prompt:
      "Scan this week's Lesson Reports across my classrooms, highlight students needing follow-up, and draft short parent notes ready for review.",
    mode: "orchestrate",
    roles: ["teacher", "admin"],
  },
  {
    id: "qp-explain-concept",
    title: "Brainstorm worked examples for completing the square",
    description:
      "Discuss visual board cues and common sign-flip traps before going live with students.",
    prompt:
      "Give me three intuitive ways to explain completing the square on the Learning Board, plus common algebra traps to watch out for.",
    mode: "discuss",
    roles: ["teacher", "student", "admin"],
  },
  {
    id: "qp-midterm-balance",
    title: "Balance difficulty across Midterm Practice Bank",
    description:
      "Check question distribution, flag overlapping stems, and generate 3 missing synthesis problems.",
    prompt:
      "Audit the Midterm Practice Bank for difficulty balance, flag near-duplicate algebra questions, and draft 3 replacement synthesis items.",
    mode: "orchestrate",
    roles: ["teacher", "admin"],
  },
  {
    id: "qp-parent-checkin",
    title: "Summarize this week's lessons & home practice",
    description:
      "Review completed classwork, upcoming assessments, and two 15-minute focus areas.",
    prompt:
      "Give me a clear breakdown of this week's completed lessons, upcoming assessments, and two focused 15-minute practice topics for home.",
    mode: "discuss",
    roles: ["parent"],
  },
  {
    id: "qp-student-coach",
    title: "Run a 25-minute guided Quadratics revision",
    description:
      "Turn recent quiz mistakes into a 3-step practice walkthrough with worked examples.",
    prompt:
      "Orchestrate a 25-minute quadratics revision session based on my recent quiz mistakes and walk me through one example step by step.",
    mode: "orchestrate",
    roles: ["student"],
  },
];

export function getPromptsForRole(role?: EduviaRole): QuickCommandPrompt[] {
  const effectiveRole: EduviaRole =
    role && role !== "pending" ? role : "teacher";
  return QUICK_PROMPTS.filter(
    (item) => !item.roles || item.roles.includes(effectiveRole),
  ).slice(0, 4);
}
