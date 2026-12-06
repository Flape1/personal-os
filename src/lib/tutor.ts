"use client";

import Anthropic from "@anthropic-ai/sdk";
import { useCallback, useMemo } from "react";
import { useStore } from "./store";

export type Provider = "anthropic" | "openrouter" | "gemini" | "xai" | "groq" | "custom";
export type AISettings = {
  provider: Provider;
  keys: Record<string, string>;
  models: Record<string, string>;
  customBaseUrl: string;
};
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

export const PROVIDERS: Record<
  Provider,
  { label: string; base: string; hint: string; keyPlaceholder: string; needsKey: boolean }
> = {
  anthropic: {
    label: "Anthropic",
    base: "",
    hint: "Get a key at console.anthropic.com (paid).",
    keyPlaceholder: "sk-ant-…",
    needsKey: true,
  },
  openrouter: {
    label: "OpenRouter",
    base: "https://openrouter.ai/api/v1",
    hint: "Get a key at openrouter.ai/keys. Has free models (marked “free”).",
    keyPlaceholder: "sk-or-…",
    needsKey: true,
  },
  gemini: {
    label: "Google Gemini",
    base: "https://generativelanguage.googleapis.com/v1beta/openai",
    hint: "Free tier: get a key at aistudio.google.com.",
    keyPlaceholder: "AIza…",
    needsKey: true,
  },
  xai: {
    label: "xAI (Grok)",
    base: "https://api.x.ai/v1",
    hint: "Get a key at console.x.ai.",
    keyPlaceholder: "xai-…",
    needsKey: true,
  },
  groq: {
    label: "Groq",
    base: "https://api.groq.com/openai/v1",
    hint: "Free tier: get a key at console.groq.com.",
    keyPlaceholder: "gsk_…",
    needsKey: true,
  },
  custom: {
    label: "Custom (OpenAI-compatible)",
    base: "",
    hint: "Any OpenAI-compatible endpoint, e.g. a local server. Key is optional.",
    keyPlaceholder: "optional",
    needsKey: false,
  },
};

const DEFAULTS: AISettings = {
  provider: "anthropic",
  keys: {},
  models: { anthropic: MODELS[0].id },
  customBaseUrl: "",
};

// Migrates the old { apiKey, model } shape.
function normalize(raw: unknown): AISettings {
  const r = (raw ?? {}) as Partial<AISettings> & { apiKey?: string; model?: string };
  if (r.provider && r.keys) {
    return { ...DEFAULTS, ...r, models: { ...DEFAULTS.models, ...r.models } } as AISettings;
  }
  return {
    ...DEFAULTS,
    keys: r.apiKey ? { anthropic: r.apiKey } : {},
    models: { anthropic: r.model || MODELS[0].id },
  };
}

export const baseUrlFor = (s: AISettings) =>
  (s.provider === "custom" ? s.customBaseUrl : PROVIDERS[s.provider].base).trim().replace(/\/+$/, "");

/** Whether the active provider is ready to use (Custom may have no key). */
export const isConfigured = (s: AISettings) =>
  s.provider === "custom" ? !!s.customBaseUrl.trim() && !!s.models.custom : !!s.keys[s.provider];

// Keys are stored separately and deliberately excluded from backups.
export function useAI() {
  const [raw, setRaw] = useStore<unknown>("os.ai", null);
  const ai = useMemo(() => normalize(raw), [raw]);
  const setAI = useCallback(
    (next: AISettings | ((p: AISettings) => AISettings)) =>
      setRaw((prev: unknown) => (typeof next === "function" ? next(normalize(prev)) : next)),
    [setRaw],
  );
  return [ai, setAI] as const;
}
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
  if (settings.provider !== "anthropic") return streamOpenAI(settings, course, messages, onText, signal);
  const model = settings.models.anthropic || MODELS[0].id;
  const client = new Anthropic({ apiKey: settings.keys.anthropic, dangerouslyAllowBrowser: true });
  const params = {
    model,
    max_tokens: 16000,
    system: systemFor(course),
    messages,
    cache_control: { type: "ephemeral" as const },
    output_config: { effort: "low" as const },
  };
  // Refusal fallback where the server supports it (Opus/Sonnet 5.5).
  let final: { stop_reason: string | null };
  if (model === "claude-haiku-5-5") {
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

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function headersFor(provider: Provider, key: string) {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (key) h.Authorization = `Bearer ${key}`;
  if (provider === "openrouter") {
    h["HTTP-Referer"] = window.location.origin;
    h["X-Title"] = "OS";
  }
  return h;
}

async function failFrom(res: Response): Promise<never> {
  let msg = res.statusText;
  try {
    const j = await res.json();
    msg = j?.error?.message ?? (Array.isArray(j) ? j[0]?.error?.message : undefined) ?? msg;
  } catch {}
  throw new HttpError(res.status, msg);
}

async function streamOpenAI(
  settings: AISettings,
  course: Course,
  messages: Anthropic.MessageParam[],
  onText: (delta: string) => void,
  signal: AbortSignal,
) {
  const { provider } = settings;
  const res = await fetch(`${baseUrlFor(settings)}/chat/completions`, {
    method: "POST",
    headers: headersFor(provider, settings.keys[provider] ?? ""),
    signal,
    body: JSON.stringify({
      model: settings.models[provider],
      stream: true,
      messages: [
        { role: "system", content: systemFor(course) },
        ...messages.map((m) => ({ role: m.role, content: typeof m.content === "string" ? m.content : "" })),
      ],
    }),
  });
  if (!res.ok) await failFrom(res);
  if (!res.body) throw new Error("Empty response from provider.");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let stop: string | null = null;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const data = t.slice(5).trim();
      if (data === "[DONE]") return { stop_reason: stop };
      try {
        const choice = JSON.parse(data).choices?.[0];
        const delta = choice?.delta?.content;
        if (typeof delta === "string" && delta) onText(delta);
        if (choice?.finish_reason) stop = choice.finish_reason;
      } catch {}
    }
  }
  return { stop_reason: stop };
}

export type ModelOption = { id: string; label: string; free?: boolean };

export async function fetchModels(settings: AISettings, signal?: AbortSignal): Promise<ModelOption[]> {
  const { provider } = settings;
  const res = await fetch(`${baseUrlFor(settings)}/models`, {
    headers: headersFor(provider, settings.keys[provider] ?? ""),
    signal,
  });
  if (!res.ok) await failFrom(res);
  const json = await res.json();
  const list: { id: string; pricing?: { prompt?: string } }[] = json.data ?? json.models ?? [];
  const out = list
    .filter((m) => typeof m.id === "string")
    .map((m) => {
      const id = provider === "gemini" ? m.id.replace(/^models\//, "") : m.id;
      const free = provider === "openrouter" && (id.endsWith(":free") || Number(m.pricing?.prompt) === 0 && m.pricing?.prompt != null);
      return { id, label: id, free };
    })
    .sort((a, b) => Number(!!b.free) - Number(!!a.free) || a.id.localeCompare(b.id));
  return out.map((m) => (m.free ? { ...m, label: `${m.id} — free` } : m));
}

export function describeError(e: unknown, provider: Provider = "anthropic") {
  if (e instanceof Anthropic.APIUserAbortError) return null;
  if (e instanceof DOMException && e.name === "AbortError") return null;
  const name = PROVIDERS[provider].label;
  const unreachable = `Couldn't reach ${name} from the browser (it may block browser requests) — try OpenRouter or another provider.`;
  if (e instanceof HttpError) {
    if (e.status === 401 || e.status === 403) return "Your API key was rejected. Check it in Settings.";
    if (e.status === 429) return "Rate limited — wait a moment and try again.";
    return `API error ${e.status}: ${e.message}`;
  }
  if (e instanceof TypeError || e instanceof Anthropic.APIConnectionError) return unreachable;
  if (e instanceof Anthropic.AuthenticationError) return "Your API key was rejected. Check it in Settings.";
  if (e instanceof Anthropic.PermissionDeniedError) return "This key can't use that model.";
  if (e instanceof Anthropic.RateLimitError) return "Rate limited — wait a moment and try again.";
  if (e instanceof Anthropic.APIError) return `API error ${e.status ?? ""}: ${e.message}`;
  return e instanceof Error ? e.message : "Something went wrong.";
}
