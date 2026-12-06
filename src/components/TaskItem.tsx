"use client";

import { useState } from "react";
import { Subtask, Task, useProjects, useTasks } from "@/lib/data";
import { dueLabel, dueTone, todayKey } from "@/lib/date";
import { uid } from "@/lib/store";

export default function TaskItem({ task }: { task: Task }) {
  const [, setTasks] = useTasks();
  const [projects] = useProjects();
  const [expanded, setExpanded] = useState(false);
  const project = projects.find((p) => p.id === task.projectId);
  const pinned = task.today === todayKey();
  const subs = task.subtasks ?? [];
  const doneSubs = subs.filter((s) => s.done).length;
  const nextStep = subs.filter((s) => !s.done).sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"))[0];

  const update = (patch: Partial<Task>) =>
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, ...patch } : t)));
  const setSubs = (fn: (s: Subtask[]) => Subtask[]) =>
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, subtasks: fn(t.subtasks ?? []) } : t)));

  return (
    <li className="py-2.5">
      <div className="group flex items-start gap-3">
        <Check done={task.done} onClick={() => update({ done: !task.done, doneAt: task.done ? null : Date.now() })} />
        <div className="min-w-0 flex-1">
          <button onClick={() => setExpanded((e) => !e)} className="block text-left">
            <span className={task.done ? "text-neutral-600 line-through" : "text-neutral-200"}>{task.title}</span>
          </button>
          <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs">
            {project && (
              <span className="flex items-center gap-1.5 text-neutral-500">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: project.color }} />
                {project.name}
              </span>
            )}
            {task.due && !task.done && <span className={dueTone(task.due)}>{dueLabel(task.due)}</span>}
            {subs.length > 0 && (
              <button onClick={() => setExpanded((e) => !e)} className="text-neutral-500 hover:text-neutral-300">
                {doneSubs}/{subs.length} steps
              </button>
            )}
            {!expanded && !task.done && nextStep && (
              <span className="text-neutral-500">
                next: {nextStep.title}
                {nextStep.due && <span className={`ml-1 ${dueTone(nextStep.due)}`}>· {dueLabel(nextStep.due)}</span>}
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-3 text-xs text-neutral-600 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
          {!task.done && (
            <button onClick={() => setExpanded((e) => !e)} className="hover:text-neutral-200">
              Steps
            </button>
          )}
          {!task.done && (
            <button onClick={() => update({ today: pinned ? null : todayKey() })} className="hover:text-neutral-200">
              {pinned ? "Unpin" : "Today"}
            </button>
          )}
          <button
            onClick={() => setTasks((prev) => prev.filter((t) => t.id !== task.id))}
            className="hover:text-red-400"
          >
            Delete
          </button>
        </div>
      </div>

      {expanded && (
        <div className="ml-7 mt-2 border-l border-neutral-800 pl-4">
          <ul>
            {subs.map((s) => (
              <li key={s.id} className="group flex items-center gap-3 py-1.5">
                <Check
                  small
                  done={s.done}
                  onClick={() =>
                    setSubs((all) =>
                      all.map((x) => (x.id === s.id ? { ...x, done: !x.done, doneAt: x.done ? null : Date.now() } : x)),
                    )
                  }
                />
                <span className={`flex-1 text-sm ${s.done ? "text-neutral-600 line-through" : "text-neutral-300"}`}>
                  {s.title}
                </span>
                {s.due && !s.done && <span className={`text-xs ${dueTone(s.due)}`}>{dueLabel(s.due)}</span>}
                <button
                  onClick={() => setSubs((all) => all.filter((x) => x.id !== s.id))}
                  className="text-xs text-neutral-700 opacity-0 hover:text-red-400 group-hover:opacity-100"
                  aria-label="Delete step"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
          <SubtaskForm onAdd={(title, due) => setSubs((all) => [...all, { id: uid(), title, due, done: false, doneAt: null }])} />
        </div>
      )}
    </li>
  );
}

function Check({ done, onClick, small }: { done: boolean; onClick: () => void; small?: boolean }) {
  return (
    <button
      aria-label={done ? "Mark incomplete" : "Mark complete"}
      onClick={onClick}
      className={`shrink-0 rounded-full border transition ${small ? "h-3 w-3" : "mt-1 h-4 w-4"} ${
        done ? "border-neutral-600 bg-neutral-600" : "border-neutral-600 hover:border-neutral-300"
      }`}
    />
  );
}

function SubtaskForm({ onAdd }: { onAdd: (title: string, due: string | null) => void }) {
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        onAdd(title.trim(), due || null);
        setTitle("");
        setDue("");
      }}
      className="flex items-center gap-3 py-1.5"
    >
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Add a step… (e.g. research, draft, submit)"
        className="flex-1 bg-transparent text-sm text-neutral-300 outline-none placeholder:text-neutral-700"
      />
      <input
        type="date"
        value={due}
        onChange={(e) => setDue(e.target.value)}
        className="bg-transparent text-xs text-neutral-500 outline-none"
      />
    </form>
  );
}
