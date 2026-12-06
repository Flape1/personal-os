"use client";

import { useState } from "react";
import { uid } from "@/lib/store";
import { useProjects, useTasks } from "@/lib/data";
import { todayKey } from "@/lib/date";

export default function TaskForm({ pinToday = false }: { pinToday?: boolean }) {
  const [, setTasks] = useTasks();
  const [projects] = useProjects();
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState("");
  const [due, setDue] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    setTasks((prev) => [
      {
        id: uid(),
        title: t,
        done: false,
        projectId: projectId || null,
        due: due || null,
        today: pinToday ? todayKey() : null,
        createdAt: Date.now(),
        doneAt: null,
      },
      ...prev,
    ]);
    setTitle("");
    setDue("");
  }

  const field = "bg-transparent text-sm text-accent outline-none";

  return (
    <form onSubmit={submit} className="border-b border-line pb-3 focus-within:border-faint">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={pinToday ? "What must get done today?" : "Add a task or assignment…"}
        className="w-full bg-transparent py-2 text-fg outline-none placeholder:text-faint"
      />
      <div className="flex flex-wrap items-center gap-4">
        <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className={field}>
          <option value="">No project</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-faint">
          Due
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={field} />
        </label>
        <button type="submit" className="ml-auto text-sm text-muted hover:text-fg">
          Add ↵
        </button>
      </div>
    </form>
  );
}
