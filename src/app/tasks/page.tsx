"use client";

import { useState } from "react";
import ProjectMark from "@/components/ProjectMark";
import Section from "@/components/Section";
import TaskForm from "@/components/TaskForm";
import TaskItem from "@/components/TaskItem";
import { nextDue, useProjects, useTasks } from "@/lib/data";
import { uid, useHydrated } from "@/lib/store";

export default function TasksPage() {
  const hydrated = useHydrated();
  const [tasks, setTasks] = useTasks();
  const [projects, setProjects] = useProjects();
  const [filter, setFilter] = useState<string>("all");
  const [showDone, setShowDone] = useState(false);
  const [editing, setEditing] = useState(false);

  if (!hydrated) return null;

  const visible = tasks.filter((t) => filter === "all" || (filter === "none" ? !t.projectId : t.projectId === filter));
  const open = visible
    .filter((t) => !t.done)
    .sort((a, b) => (nextDue(a) ?? "9999").localeCompare(nextDue(b) ?? "9999") || b.createdAt - a.createdAt);
  const done = visible.filter((t) => t.done).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0));

  const chip = (id: string, label: React.ReactNode) => (
    <button
      key={id}
      onClick={() => setFilter(id)}
      className={`text-sm transition ${filter === id ? "text-neutral-100" : "text-neutral-600 hover:text-neutral-300"}`}
    >
      {label}
    </button>
  );

  return (
    <div>
      <h1 className="text-3xl font-light tracking-tight text-neutral-100">Tasks</h1>

      <div className="mt-6 flex flex-wrap items-center gap-5">
        {chip("all", "All")}
        {projects.map((p) =>
          chip(
            p.id,
            <span className="flex items-center gap-1.5">
              <ProjectMark project={p} />
              {p.name}
            </span>,
          ),
        )}
        {chip("none", "Inbox")}
        <button onClick={() => setEditing((e) => !e)} className="ml-auto text-xs text-neutral-600 hover:text-neutral-300">
          {editing ? "Done" : "Edit projects"}
        </button>
      </div>

      {editing && (
        <div className="mt-4 space-y-2 border-l border-neutral-800 pl-4">
          {projects.map((p) => {
            const set = (patch: Partial<typeof p>) =>
              setProjects((ps) => ps.map((x) => (x.id === p.id ? { ...x, ...patch } : x)));
            return (
              <div key={p.id} className="group flex items-center gap-3">
                <input
                  value={p.emoji ?? ""}
                  onChange={(e) => set({ emoji: [...e.target.value].slice(-2).join("") || undefined })}
                  placeholder="🙂"
                  aria-label="Emoji"
                  className="w-8 bg-transparent text-center text-base outline-none placeholder:opacity-20"
                />
                <input
                  type="color"
                  value={p.color}
                  onChange={(e) => set({ color: e.target.value })}
                  aria-label="Color"
                  className="h-4 w-4 cursor-pointer bg-transparent"
                />
                <input
                  value={p.name}
                  onChange={(e) => set({ name: e.target.value })}
                  className="flex-1 border-b border-neutral-800 bg-transparent py-1 text-sm text-neutral-200 outline-none focus:border-neutral-600"
                />
                <button
                  onClick={() => {
                    const n = tasks.filter((t) => t.projectId === p.id).length;
                    if (!confirm(`Delete "${p.name}"?${n ? ` Its ${n} task(s) move to Inbox.` : ""}`)) return;
                    setTasks((ts) => ts.map((t) => (t.projectId === p.id ? { ...t, projectId: null } : t)));
                    setProjects((ps) => ps.filter((x) => x.id !== p.id));
                    if (filter === p.id) setFilter("all");
                  }}
                  className="text-xs text-neutral-700 opacity-0 hover:text-red-400 group-hover:opacity-100"
                >
                  Delete
                </button>
              </div>
            );
          })}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget;
              const name = (f.elements.namedItem("name") as HTMLInputElement).value.trim();
              if (!name) return;
              const palette = ["#f59e0b", "#38bdf8", "#a78bfa", "#34d399", "#f472b6", "#fb7185", "#facc15"];
              setProjects((ps) => [...ps, { id: uid(), name, color: palette[ps.length % palette.length] }]);
              f.reset();
            }}
            className="flex items-center gap-3 pt-2"
          >
            <span className="w-8 text-center text-neutral-600">+</span>
            <input
              name="name"
              placeholder="New project name ↵"
              className="flex-1 bg-transparent py-1 text-sm text-neutral-300 outline-none placeholder:text-neutral-600"
            />
          </form>
        </div>
      )}

      <div className="mt-10">
        <TaskForm />
      </div>

      <ul className="mt-4">
        {open.map((t) => (
          <TaskItem key={t.id} task={t} />
        ))}
      </ul>
      {open.length === 0 && <p className="py-6 text-sm text-neutral-600">All clear.</p>}

      {done.length > 0 && (
        <Section
          title={`Completed · ${done.length}`}
          hint={
            <span className="flex gap-4">
              <button onClick={() => setShowDone((s) => !s)} className="hover:text-neutral-300">
                {showDone ? "Hide" : "Show"}
              </button>
              {showDone && (
                <button
                  onClick={() => setTasks((prev) => prev.filter((t) => !done.some((d) => d.id === t.id)))}
                  className="hover:text-red-400"
                >
                  Clear
                </button>
              )}
            </span>
          }
        >
          {showDone && (
            <ul>
              {done.map((t) => (
                <TaskItem key={t.id} task={t} />
              ))}
            </ul>
          )}
        </Section>
      )}
    </div>
  );
}
