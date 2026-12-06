"use client";

import { useState } from "react";
import ProjectMark from "@/components/ProjectMark";
import Section from "@/components/Section";
import { useFocus, useProjects, useReflections, useTasks } from "@/lib/data";
import { shortDate, todayKey, weekDays } from "@/lib/date";
import { useHydrated } from "@/lib/store";

const DAY = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function ReviewPage() {
  return useHydrated() ? <Review /> : null;
}

function Review() {
  const [offset, setOffset] = useState(0);
  const [tasks] = useTasks();
  const [focus] = useFocus();
  const [projects] = useProjects();
  const [reflections, setReflections] = useReflections();

  const days = weekDays(offset);
  const inWeek = (key: string | null) => key != null && key >= days[0] && key <= days[6];
  const keyOf = (ts: number | null) => (ts == null ? null : todayKey(new Date(ts)));
  const today = todayKey();

  // Finished work (tasks + steps) this week
  const completed = tasks.filter((t) => inWeek(keyOf(t.doneAt)));
  const stepsDone = tasks.flatMap((t) => (t.subtasks ?? []).filter((s) => inWeek(keyOf(s.doneAt))));

  // Focus minutes
  const weekFocus = focus.filter((f) => inWeek(f.date));
  const perDay = days.map((d) => weekFocus.filter((f) => f.date === d).reduce((s, f) => s + f.minutes, 0));
  const totalFocus = perDay.reduce((a, b) => a + b, 0);
  const maxDay = Math.max(60, ...perDay);

  // Deadlines that fell in this week: met / late / missed
  const deadlines = tasks
    .filter((t) => inWeek(t.due) && t.due! <= today)
    .map((t) => {
      const done = keyOf(t.doneAt);
      const status = done && done <= t.due! ? "met" : done ? "late" : "missed";
      return { t, status };
    });
  const met = deadlines.filter((d) => d.status === "met").length;

  // Per-project breakdown
  const byProject = [...projects, { id: null as string | null, name: "Inbox", color: "#525252", emoji: undefined as string | undefined }].map((p) => {
    const ids = new Set(tasks.filter((t) => t.projectId === p.id).map((t) => t.id));
    const mins = weekFocus.filter((f) => f.taskId && ids.has(f.taskId)).reduce((s, f) => s + f.minutes, 0);
    const done = completed.filter((t) => t.projectId === p.id).length;
    return { ...p, mins, done };
  });
  const maxProject = Math.max(1, ...byProject.map((p) => p.mins));

  const weekKey = days[0];
  const insights = buildInsights({ perDay, totalFocus, deadlines, byProject, offset });

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl font-light tracking-tight text-neutral-100">Weekly review</h1>
        <div className="flex gap-4 text-sm text-neutral-500">
          <button onClick={() => setOffset((o) => o - 1)} className="hover:text-neutral-200">←</button>
          <span className="tabular-nums">
            {shortDate(days[0])} – {shortDate(days[6])}
          </span>
          <button
            onClick={() => setOffset((o) => Math.min(0, o + 1))}
            disabled={offset === 0}
            className="hover:text-neutral-200 disabled:opacity-30"
          >
            →
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
        <Big value={completed.length} label="tasks done" />
        <Big value={stepsDone.length} label="steps done" />
        <Big value={`${Math.floor(totalFocus / 60)}h ${totalFocus % 60}m`} label="focused" />
        <Big value={deadlines.length ? `${met}/${deadlines.length}` : "—"} label="deadlines met" />
      </div>

      {insights.length > 0 && (
        <Section title="Analysis">
          <ul className="space-y-2 text-sm text-neutral-300">
            {insights.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="text-neutral-600">—</span>
                {s}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Focus by day">
        <div className="flex h-32 items-end gap-3">
          {perDay.map((m, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-2">
              <span className="text-xs tabular-nums text-neutral-600">{m || ""}</span>
              <div
                className={`w-full rounded-sm ${days[i] === today ? "bg-neutral-300" : "bg-neutral-700"}`}
                style={{ height: `${(m / maxDay) * 80}px`, minHeight: m ? 2 : 0 }}
              />
              <span className="text-xs text-neutral-600">{DAY[i]}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="By project">
        <ul className="space-y-3">
          {byProject
            .filter((p) => p.mins || p.done || p.id)
            .map((p) => (
              <li key={p.id ?? "none"} className="text-sm">
                <div className="flex justify-between">
                  <span className="flex items-center gap-2 text-neutral-300">
                    <ProjectMark project={{ ...p, id: p.id ?? "" }} />
                    {p.name}
                  </span>
                  <span className="tabular-nums text-neutral-500">
                    {p.mins}m · {p.done} done
                  </span>
                </div>
                <div className="mt-1.5 h-1 rounded-full bg-neutral-900">
                  <div className="h-1 rounded-full" style={{ width: `${(p.mins / maxProject) * 100}%`, background: p.color }} />
                </div>
              </li>
            ))}
        </ul>
      </Section>

      {deadlines.length > 0 && (
        <Section title="Deadlines">
          <ul className="space-y-2 text-sm">
            {deadlines.map(({ t, status }) => (
              <li key={t.id} className="flex justify-between">
                <span className="text-neutral-300">{t.title}</span>
                <span
                  className={
                    status === "met" ? "text-emerald-400/80" : status === "late" ? "text-amber-400" : "text-red-400"
                  }
                >
                  {status === "met" ? "on time" : status} · {shortDate(t.due!)}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {completed.length > 0 && (
        <Section title="Completed">
          <ul className="space-y-1.5 text-sm text-neutral-500">
            {completed.map((t) => (
              <li key={t.id}>{t.title}</li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Reflection" hint="What worked? What will you change next week?">
        <textarea
          value={reflections[weekKey] ?? ""}
          onChange={(e) => setReflections((r) => ({ ...r, [weekKey]: e.target.value }))}
          placeholder="Write a few honest lines…"
          className="min-h-32 w-full resize-none bg-transparent text-sm leading-relaxed text-neutral-300 outline-none placeholder:text-neutral-700"
        />
      </Section>
    </div>
  );
}

function Big({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div>
      <p className="text-2xl font-light tabular-nums text-neutral-100">{value}</p>
      <p className="mt-1 text-xs text-neutral-600">{label}</p>
    </div>
  );
}

function buildInsights({
  perDay,
  totalFocus,
  deadlines,
  byProject,
  offset,
}: {
  perDay: number[];
  totalFocus: number;
  deadlines: { status: string }[];
  byProject: { name: string; mins: number }[];
  offset: number;
}) {
  const out: string[] = [];
  const active = perDay.filter((m) => m > 0).length;
  if (totalFocus === 0) {
    out.push(
      offset === 0
        ? "No focus sessions yet this week. Start one 25-minute block today — starting is the hard part."
        : "No focus sessions logged this week.",
    );
  } else {
    const best = perDay.indexOf(Math.max(...perDay));
    out.push(`You focused on ${active} of 7 days. ${DAY[best]} was your strongest day (${perDay[best]}m).`);
    if (active <= 3) out.push("Aim for a short session every day rather than a few big ones — consistency beats cramming.");
  }
  const missed = deadlines.filter((d) => d.status === "missed").length;
  const late = deadlines.filter((d) => d.status === "late").length;
  if (missed) out.push(`${missed} deadline${missed > 1 ? "s" : ""} still open past due. Do these before anything new.`);
  if (late) out.push(`${late} finished late. Split the next big assignment into dated steps so the work starts earlier.`);
  if (deadlines.length && !missed && !late) out.push("Every deadline this week was met on time. 👏");
  const worked = byProject.filter((p) => p.mins > 0).sort((a, b) => b.mins - a.mins);
  if (worked.length > 1 && totalFocus > 0) {
    const share = Math.round((worked[0].mins / totalFocus) * 100);
    if (share >= 70) out.push(`${share}% of your focus went to ${worked[0].name}. Check the others aren't being neglected.`);
  }
  const neglected = byProject.filter((p) => p.mins === 0 && p.name !== "Inbox");
  if (totalFocus > 0 && neglected.length) out.push(`No focus time on ${neglected.map((p) => p.name).join(", ")} this week.`);
  return out;
}
