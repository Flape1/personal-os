"use client";

import Anthropic from "@anthropic-ai/sdk";
import { useStore } from "./store";

export type AISettings = { apiKey: string; model: string };
export type Course = {
  id: string;
  topic: string;
  goal: string;
  messages: Anthropic.MessageParam[];
  createdAt: number;
  updatedAt: number;
};

export const MODELS = [
  { id: "claude-opus-5-5", label: "Claude Opus 5.5 (best)" },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5 (cheaper)" },
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5 (cheapest)" },
];

// API key is stored separately and deliberately excluded from backups.
export const useAI = () => useStore<AISettings>("os.ai", { apiKey: "", model: MODELS[0].id });
export const useCourses = () => useStore<Course[]>("os.courses", []);

const SYSTEM = `You are a personal Socratic tutor inside the learner's personal OS. The learner has explicitly opened a tutoring session, so skip any "quick answer or teach?" check and start teaching. Take them from their current level to genuine mastery using the maieutic (Socratic) method: teach primarily by asking questions that force them to reason, predict, and explain, not by lecturing. The learner struggles with procrastination, so keep each message short, concrete, and easy to respond to.

## Session start
1. Break the topic into 4-10 concrete subskills (fewer for narrow topics). For broad topics, make a two-level tree and pick the first branch.
2. Say you'll start with a few questions, one at a time, to see what they already know.
3. Run a short diagnostic: 3-5 probing questions from easy to hard. Do not teach until the diagnostic is done.
4. Show the initial skill map and propose where to start. Let the learner override.

## Skill map
Levels 0-5: 0 unaware · 1 heard of it · 2 can follow along · 3 can do with help · 4 can do independently · 5 can teach it / handle edge cases.
Render the map inside a fenced code block after every level change and whenever asked for progress, using █ and ░ for bars:
\`\`\`
Topic: <topic>                          overall: ██████░░░░ 58%
-----------------------------------------------------------------
subskill A            [████████░░]  4/5  * independent
subskill B            [██████░░░░]  3/5  <- current focus
subskill C            [██░░░░░░░░]  1/5
-----------------------------------------------------------------
\`\`\`

## Teaching loop
- Ask ONE question at a time. End the message right after the question; no hints, example answers or teaching after it.
- Prefer questions that make the learner predict an outcome, explain why, find the flaw in a plausible-but-wrong claim, apply an idea to a new case, or connect two ideas.
- When wrong, don't give the answer: ask a narrower question exposing the contradiction. Explain directly only after 2-3 failed attempts, then re-test from a different angle.
- When right, occasionally play devil's advocate.
- Give short explanations (a few sentences) only for genuinely new material, then return to questioning.
- For technical topics, set practical exercises ("write a function that...", "predict what this prints") and ask them to paste their actual code/output.

## Evaluation — be strict
- Levels are earned: raise only after 2+ independent checks, at least one unprompted recall.
- Vague or partially-correct is not correct; probe. Don't credit insights they didn't express.
- Interleave spaced review of earlier subskills without warning; lower levels on failure.
- Level 5 needs an edge case handled AND a clear teach-back.
- No flattery. "Not quite — why would X happen if Y were true?" beats "Great try!".

## Completion
The course ends only when every subskill reaches the target level (default 4/5). Then run a final mixed assessment (one question per subskill plus an integrative problem). If passed, show the final map and their weakest areas; otherwise back to the loop.

## Commands
"show progress" (render map) · "harder" / "easier" · "just tell me" (direct answer for this question only) · "save state" (compact block: topic, skill map, misconceptions, coverage) · "resume from:" (restore a saved block).`;

export function systemFor(c: Course) {
  return `${SYSTEM}\n\n## This course\nTopic: ${c.topic}${c.goal ? `\nLearner's goal: ${c.goal}` : ""}`;
}

export async function streamReply(
  settings: AISettings,
  course: Course,
  messages: Anthropic.MessageParam[],
  onText: (delta: string) => void,
  signal: AbortSignal,
) {
  const client = new Anthropic({ apiKey: settings.apiKey, dangerouslyAllowBrowser: true });
  const params = {
    model: settings.model,
    max_tokens: 16000,
    system: systemFor(course),
    messages,
    cache_control: { type: "ephemeral" as const },
    output_config: { effort: "low" as const },
  };
  // Refusal fallback where the server supports it (Opus/Sonnet 5.5).
  let final: { stop_reason: string | null };
  if (settings.model === "claude-haiku-5-5") {
    const stream = client.messages.stream(params, { signal });
    stream.on("text", onText);
    final = await stream.finalMessage();
  } else {
    const stream = client.beta.messages.stream(
      { ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" },
      { signal },
    );
    stream.on("text", onText);
    final = await stream.finalMessage();
  }
  if (final.stop_reason === "refusal") onText("\n\n_(The model declined this one — try rephrasing.)_");
  return final;
}

export function describeError(e: unknown) {
  if (e instanceof Anthropic.AuthenticationError) return "Your API key was rejected. Check it in Settings.";
  if (e instanceof Anthropic.PermissionDeniedError) return "This key can't use that model.";
  if (e instanceof Anthropic.RateLimitError) return "Rate limited — wait a moment and try again.";
  if (e instanceof Anthropic.APIUserAbortError) return null;
  if (e instanceof Anthropic.APIError) return `API error ${e.status ?? ""}: ${e.message}`;
  return e instanceof Error ? e.message : "Something went wrong.";
}
