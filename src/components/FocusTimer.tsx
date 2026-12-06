"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { useFocus, useTasks } from "@/lib/data";
import { todayKey } from "@/lib/date";

type Running = { endsAt: number; minutes: number; taskId: string | null } | null;

const LENGTHS = [25, 50];
const clock = () => Date.now();

export default function FocusTimer() {
  const [running, setRunning] = useStore<Running>("os.timer", null);
  const [, setFocus] = useFocus();
  const [tasks] = useTasks();
  const [taskId, setTaskId] = useState("");
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(clock());
    tick();
    const i = setInterval(tick, 1000);
    return () => clearInterval(i);
  }, [running]);

  const left = running && now ? Math.max(0, running.endsAt - now) : (running?.minutes ?? 0) * 60_000;

  useEffect(() => {
    if (running && left === 0) {
      setFocus((p) => [...p, { date: todayKey(), minutes: running.minutes, taskId: running.taskId }]);
      setRunning(null);
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        new Notification("Focus session done. Take 5.");
      }
    }
  }, [running, left, setFocus, setRunning]);

  function start(minutes: number) {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission();
    }
    const t = clock();
    setRunning({ endsAt: t + minutes * 60_000, minutes, taskId: taskId || null });
  }

  function stop() {
    if (!running) return;
    const done = Math.floor((running.minutes * 60_000 - left) / 60_000);
    if (done > 0) setFocus((p) => [...p, { date: todayKey(), minutes: done, taskId: running.taskId }]);
    setRunning(null);
  }

  const open = tasks.filter((t) => !t.done);

  if (running) {
    const m = Math.floor(left / 60_000);
    const s = Math.floor((left % 60_000) / 1000);
    const task = tasks.find((t) => t.id === running.taskId);
    return (
      <div className="text-center">
        <p className="font-mono text-6xl font-light tabular-nums text-fg">
          {String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
        </p>
        <p className="mt-3 text-sm text-muted">{task ? task.title : "Focusing"}</p>
        <button onClick={stop} className="mt-6 text-sm text-faint hover:text-ink">
          Stop
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <select
        value={taskId}
        onChange={(e) => setTaskId(e.target.value)}
        className="min-w-0 flex-1 truncate bg-transparent text-sm text-accent outline-none"
      >
        <option value="">What will you work on?</option>
        {open.map((t) => (
          <option key={t.id} value={t.id}>
            {t.title}
          </option>
        ))}
      </select>
      {LENGTHS.map((m) => (
        <button
          key={m}
          onClick={() => start(m)}
          className="rounded-full border border-line px-4 py-1.5 text-sm text-ink transition hover:border-muted"
        >
          {m} min
        </button>
      ))}
    </div>
  );
}
