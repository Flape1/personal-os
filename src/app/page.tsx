"use client";

import Link from "next/link";
import FocusTimer from "@/components/FocusTimer";
import Section from "@/components/Section";
import TaskForm from "@/components/TaskForm";
import TaskItem from "@/components/TaskItem";
import { nextDue, useFocus, useTasks } from "@/lib/data";
import { daysUntil, todayKey } from "@/lib/date";
import { useHydrated } from "@/lib/store";

import type { Task } from "@/lib/data";

const byDue = (a: Task, b: Task) => (nextDue(a) ?? "9999").localeCompare(nextDue(b) ?? "9999");

export default function Dashboard() {
  return useHydrated() ? <DashboardView /> : null;
}

function DashboardView() {
  const [tasks] = useTasks();
  const [focus] = useFocus();
  const today = todayKey();

  const open = tasks.filter((t) => !t.done);
  const dueIn = (t: Task) => {
    const d = nextDue(t);
    return d == null ? null : daysUntil(d);
  };
  const overdue = open.filter((t) => (dueIn(t) ?? 0) < 0).sort(byDue);
  const upcoming = open.filter((t) => {
    const n = dueIn(t);
    return n != null && n >= 0 && n <= 7;
  }).sort(byDue);
  const pinned = tasks.filter((t) => t.today === today && (!t.done || isToday(t.doneAt)));

  const doneToday = tasks.filter((t) => isToday(t.doneAt)).length;
  const focusToday = focus.filter((f) => f.date === today).reduce((s, f) => s + f.minutes, 0);
  const streak = focusStreak(focus.map((f) => f.date));

  const hour = new Date().getHours();
  const greeting = hour < 5 ? "Late night" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div>
      <header>
        <p className="text-sm text-neutral-500">
          {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
        </p>
        <h1 className="mt-1 text-3xl font-light tracking-tight text-neutral-100">{greeting}.</h1>
        <div className="mt-6 flex gap-8 text-sm">
          <Stat value={doneToday} label="done today" />
          <Stat value={`${focusToday}m`} label="focused" />
          <Stat value={streak} label={streak === 1 ? "day streak" : "day streak"} />
        </div>
      </header>

      {overdue.length > 0 && (
        <Section title="Overdue" hint={<span className="text-red-400">{overdue.length} late — do these first</span>}>
          <ul>{overdue.map((t) => <TaskItem key={t.id} task={t} />)}</ul>
        </Section>
      )}

      <Section title="Today's focus" hint={pinned.length > 3 ? "Keep it to 3" : "Pick up to 3"}>
        {pinned.length === 0 && (
          <p className="py-2 text-sm text-neutral-600">
            Nothing pinned. Choose the 1–3 things that make today a win.
          </p>
        )}
        <ul>{pinned.map((t) => <TaskItem key={t.id} task={t} />)}</ul>
        <div className="mt-2">
          <TaskForm pinToday />
        </div>
      </Section>

      <Section title="Focus">
        <FocusTimer />
      </Section>

      <Section title="Next 7 days" hint={<Link href="/tasks" className="hover:text-neutral-300">All tasks →</Link>}>
        {upcoming.length === 0 ? (
          <p className="py-2 text-sm text-neutral-600">No deadlines this week.</p>
        ) : (
          <ul>{upcoming.map((t) => <TaskItem key={t.id} task={t} />)}</ul>
        )}
      </Section>
    </div>
  );
}

function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div>
      <span className="text-neutral-100 tabular-nums">{value}</span>{" "}
      <span className="text-neutral-600">{label}</span>
    </div>
  );
}

function isToday(ts: number | null) {
  return ts != null && todayKey(new Date(ts)) === todayKey();
}

function focusStreak(dates: string[]) {
  const set = new Set(dates);
  const d = new Date();
  if (!set.has(todayKey(d))) d.setDate(d.getDate() - 1); // today not lost yet
  let n = 0;
  while (set.has(todayKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
