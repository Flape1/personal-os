"use client";

import { useEffect, useRef, useState } from "react";
import type Anthropic from "@anthropic-ai/sdk";
import { uid, useHydrated, useStore } from "@/lib/store";
import {
  Course,
  describeError,
  fetchModels,
  isConfigured,
  MODELS,
  type ModelOption,
  PROVIDERS,
  type Provider,
  streamReply,
  useAI,
  useCourses,
} from "@/lib/tutor";

const SUGGESTED = [
  { topic: "Agentic AI engineering", goal: "Build and ship production LLM agents: API calls, tool use, agent loops, RAG, evals, MCP, multi-agent systems." },
  { topic: "Machine learning fundamentals", goal: "Understand and implement core ML: data, models, training, evaluation, PyTorch." },
];

export default function LearnPage() {
  return useHydrated() ? <Learn /> : null;
}

function Learn() {
  const [courses, setCourses] = useCourses();
  const [ai] = useAI();
  const [openId, setOpenId] = useState<string | null>(null);
  const [settings, setSettings] = useState(!isConfigured(ai));
  const course = courses.find((c) => c.id === openId);

  if (course) return <Session course={course} onBack={() => setOpenId(null)} />;

  function create(topic: string, goal: string) {
    const c: Course = { id: uid(), topic, goal, messages: [], createdAt: Date.now(), updatedAt: Date.now() };
    setCourses((p) => [c, ...p]);
    setOpenId(c.id);
  }

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl font-light tracking-tight text-fg">Learn</h1>
        <button onClick={() => setSettings((s) => !s)} className="text-sm text-muted hover:text-fg">
          {settings ? "Close settings" : "Settings"}
        </button>
      </div>
      <p className="mt-2 text-sm text-faint">
        One field, one question at a time. The tutor asks; you think.
      </p>

      {settings && <Settings onDone={() => setSettings(false)} />}

      {courses.length > 0 && (
        <ul className="mt-10 divide-y divide-subtle">
          {[...courses]
            .sort((a, b) => b.updatedAt - a.updatedAt)
            .map((c) => (
              <li key={c.id} className="group flex items-center">
                <button onClick={() => setOpenId(c.id)} className="block flex-1 py-4 text-left">
                  <p className="text-fg">{c.topic}</p>
                  <p className="mt-1 text-sm text-faint">
                    {c.messages.length ? `${Math.ceil(c.messages.length / 2)} exchanges` : "Not started"} · last{" "}
                    {new Date(c.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  </p>
                </button>
                <button
                  onClick={() => confirm(`Delete "${c.topic}" and its history?`) && setCourses((p) => p.filter((x) => x.id !== c.id))}
                  className="text-xs text-faint opacity-0 hover:text-danger group-hover:opacity-100"
                >
                  Delete
                </button>
              </li>
            ))}
        </ul>
      )}

      <NewCourse onCreate={create} hasCourses={courses.length > 0} />
    </div>
  );
}

function Settings({ onDone }: { onDone: () => void }) {
  const [ai, setAI] = useAI();
  const [draft, setDraft] = useState(ai);
  const [models, setModels] = useState<ModelOption[]>([]);
  const p = draft.provider;
  const info = PROVIDERS[p];
  const key = draft.keys[p] ?? "";
  const model = draft.models[p] ?? "";
  const canList = p !== "anthropic" && (p === "openrouter" || !!key || p === "custom") && (p !== "custom" || !!draft.customBaseUrl.trim());

  useEffect(() => {
    if (!canList) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetchModels(draft, ctrl.signal)
        .then(setModels)
        .catch(() => !ctrl.signal.aborted && setModels([]));
    }, 400);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canList, p, key, draft.customBaseUrl]);

  const shown = canList ? models : [];
  const field = "mt-1 block w-full border-b border-line bg-transparent py-1.5 text-sm text-fg outline-none focus:border-faint";
  const setModel = (m: string) => setDraft((d) => ({ ...d, models: { ...d.models, [p]: m } }));

  return (
    <div className="mt-8 space-y-4 border-l border-line pl-4">
      <label className="block text-sm text-muted">
        Provider
        <select
          value={p}
          onChange={(e) => {
            setModels([]);
            setDraft((d) => ({ ...d, provider: e.target.value as Provider }));
          }}
          className="mt-1 block bg-transparent text-sm text-ink outline-none"
        >
          {(Object.keys(PROVIDERS) as Provider[]).map((k) => (
            <option key={k} value={k}>
              {PROVIDERS[k].label}
            </option>
          ))}
        </select>
      </label>
      {p === "custom" && (
        <label className="block text-sm text-muted">
          Base URL
          <input
            value={draft.customBaseUrl}
            onChange={(e) => setDraft((d) => ({ ...d, customBaseUrl: e.target.value }))}
            placeholder="https://example.com/v1"
            className={`${field} font-mono`}
          />
        </label>
      )}
      <label className="block text-sm text-muted">
        API key
        <input
          type="password"
          value={key}
          onChange={(e) => setDraft((d) => ({ ...d, keys: { ...d.keys, [p]: e.target.value } }))}
          placeholder={info.keyPlaceholder}
          className={`${field} font-mono`}
        />
      </label>
      <div className="text-sm text-muted">
        Model
        {p === "anthropic" ? (
          <select
            value={model || MODELS[0].id}
            onChange={(e) => setModel(e.target.value)}
            className="mt-1 block bg-transparent text-sm text-ink outline-none"
          >
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        ) : (
          <>
            {shown.length > 0 && (
              <select
                value={shown.some((m) => m.id === model) ? model : ""}
                onChange={(e) => e.target.value && setModel(e.target.value)}
                className="mt-1 block w-full bg-transparent text-sm text-ink outline-none"
              >
                <option value="">Select a model…</option>
                {shown.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            )}
            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="or type a model id"
              className={`${field} font-mono`}
            />
          </>
        )}
      </div>
      <p className="text-xs leading-relaxed text-faint">
        {info.hint} Your key stays in this browser only, is sent straight to {info.label}, and is never included in
        backups.
      </p>
      <button
        onClick={() => {
          setAI({
            ...draft,
            keys: Object.fromEntries(Object.entries(draft.keys).map(([k, v]) => [k, v.trim()])),
            models: Object.fromEntries(Object.entries(draft.models).map(([k, v]) => [k, v.trim()])),
            customBaseUrl: draft.customBaseUrl.trim(),
          });
          onDone();
        }}
        className="text-sm text-ink hover:text-fg"
      >
        Save
      </button>
    </div>
  );
}

function NewCourse({ onCreate, hasCourses }: { onCreate: (t: string, g: string) => void; hasCourses: boolean }) {
  const [topic, setTopic] = useState("");
  const [goal, setGoal] = useState("");
  return (
    <section className="mt-14">
      <h2 className="mb-3 text-xs font-medium uppercase tracking-widest text-muted">
        {hasCourses ? "New course" : "Start here"}
      </h2>
      {!hasCourses && (
        <div className="mb-6 space-y-2">
          {SUGGESTED.map((s) => (
            <button key={s.topic} onClick={() => onCreate(s.topic, s.goal)} className="block text-left">
              <span className="text-fg hover:text-fg">{s.topic} →</span>
              <span className="block text-sm text-faint">{s.goal}</span>
            </button>
          ))}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (topic.trim()) onCreate(topic.trim(), goal.trim());
        }}
        className="border-b border-line pb-3 focus-within:border-faint"
      >
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="What do you want to master?"
          className="w-full bg-transparent py-2 text-fg outline-none placeholder:text-faint"
        />
        <div className="flex gap-4">
          <input
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="Why / what you want to be able to do (optional)"
            className="flex-1 bg-transparent text-sm text-accent outline-none placeholder:text-faint"
          />
          <button type="submit" className="text-sm text-muted hover:text-fg">
            Start ↵
          </button>
        </div>
      </form>
    </section>
  );
}

const COMMANDS = ["show progress", "harder", "easier", "just tell me", "save state"];
type Running = { endsAt: number; minutes: number; taskId: string | null } | null;

function Session({ course, onBack }: { course: Course; onBack: () => void }) {
  const [, setCourses] = useCourses();
  const [ai] = useAI();
  const [timer, setTimer] = useStore<Running>("os.timer", null);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => endRef.current?.scrollIntoView({ block: "end" }), [course.messages.length, streaming]);
  useEffect(() => () => abortRef.current?.abort(), []);

  const save = (messages: Anthropic.MessageParam[]) =>
    setCourses((p) => p.map((c) => (c.id === course.id ? { ...c, messages, updatedAt: Date.now() } : c)));

  async function send(text: string) {
    if (!text.trim() || streaming != null) return;
    if (!isConfigured(ai)) return setError("Add your API key in Learn → Settings first.");
    setError(null);
    setInput("");
    const messages: Anthropic.MessageParam[] = [...course.messages, { role: "user", content: text.trim() }];
    save(messages);
    setStreaming("");
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    let acc = "";
    try {
      await streamReply(ai, course, messages, (d) => setStreaming((acc += d)), ctrl.signal);
      save([...messages, { role: "assistant", content: acc }]);
    } catch (e) {
      const msg = describeError(e, ai.provider);
      if (acc) save([...messages, { role: "assistant", content: acc }]);
      else save(course.messages); // roll back so they can resend
      if (msg) {
        setError(msg);
        if (!acc) setInput(text);
      }
    } finally {
      setStreaming(null);
    }
  }

  function startFocus() {
    setTimer({ endsAt: Date.now() + 25 * 60_000, minutes: 25, taskId: null });
  }

  const started = course.messages.length > 0;

  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <button onClick={onBack} className="text-muted hover:text-fg">
          ← Learn
        </button>
        {timer ? (
          <TimerBadge endsAt={timer.endsAt} />
        ) : (
          <button onClick={startFocus} className="text-muted hover:text-fg">
            Start 25 min focus
          </button>
        )}
      </div>
      <h1 className="mt-8 text-2xl font-light tracking-tight text-fg">{course.topic}</h1>

      <div className="mt-8 space-y-8">
        {course.messages.map((m, i) => (
          <Message key={i} role={m.role} text={typeof m.content === "string" ? m.content : ""} />
        ))}
        {streaming != null && <Message role="assistant" text={streaming || "…"} />}
        <div ref={endRef} />
      </div>

      {!started && streaming == null && (
        <button
          onClick={() => send(`Teach me ${course.topic}.${course.goal ? ` My goal: ${course.goal}` : ""}`)}
          className="mt-4 rounded-full border border-line px-5 py-2 text-sm text-fg transition hover:border-muted"
        >
          Begin diagnostic
        </button>
      )}

      {error && <p className="mt-6 text-sm text-danger">{error}</p>}

      {started && (
        <div className="sticky bottom-0 mt-10 bg-bg pb-6 pt-3">
          <div className="mb-2 flex flex-wrap gap-4">
            {COMMANDS.map((c) => (
              <button
                key={c}
                onClick={() => send(c)}
                disabled={streaming != null}
                className="text-xs text-faint hover:text-ink disabled:opacity-40"
              >
                {c}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="border-b border-line focus-within:border-faint"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              rows={Math.min(8, Math.max(1, input.split("\n").length))}
              placeholder={streaming != null ? "Tutor is thinking…" : "Your answer… (Shift+Enter for new line)"}
              className="w-full resize-none bg-transparent py-2 text-fg outline-none placeholder:text-faint"
            />
          </form>
          {streaming != null && (
            <button onClick={() => abortRef.current?.abort()} className="mt-2 text-xs text-faint hover:text-ink">
              Stop
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function TimerBadge({ endsAt }: { endsAt: number }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const i = setInterval(tick, 1000);
    return () => clearInterval(i);
  }, []);
  const left = now ? Math.max(0, endsAt - now) : 0;
  return (
    <span className="font-mono tabular-nums text-accent">
      {String(Math.floor(left / 60_000)).padStart(2, "0")}:{String(Math.floor((left % 60_000) / 1000)).padStart(2, "0")}
    </span>
  );
}

function Message({ role, text }: { role: string; text: string }) {
  if (role === "user") {
    return <p className="whitespace-pre-wrap border-l border-line pl-4 text-accent">{text}</p>;
  }
  // Split fenced code blocks (skill maps, code) into monospace.
  const parts = text.split(/```[a-z]*\n?/);
  return (
    <div className="space-y-3 leading-relaxed text-fg">
      {parts.map((p, i) =>
        i % 2 ? (
          <pre key={i} className="overflow-x-auto rounded-md bg-subtle p-4 font-mono text-xs leading-relaxed text-ink">
            {p.replace(/\n$/, "")}
          </pre>
        ) : (
          p.trim() && (
            <p key={i} className="whitespace-pre-wrap">
              {p.trim()}
            </p>
          )
        ),
      )}
    </div>
  );
}
