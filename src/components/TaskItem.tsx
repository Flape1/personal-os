"use client";

import { Task, useProjects, useTasks } from "@/lib/data";
import { dueLabel, dueTone, todayKey } from "@/lib/date";

export default function TaskItem({ task }: { task: Task }) {
  const [, setTasks] = useTasks();
  const [projects] = useProjects();
  const project = projects.find((p) => p.id === task.projectId);
  const pinned = task.today === todayKey();

  const update = (patch: Partial<Task>) =>
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, ...patch } : t)));

  return (
    <li className="group flex items-start gap-3 py-2.5">
      <button
        aria-label={task.done ? "Mark incomplete" : "Mark complete"}
        onClick={() => update({ done: !task.done, doneAt: task.done ? null : Date.now() })}
        className={`mt-1 h-4 w-4 shrink-0 rounded-full border transition ${
          task.done ? "border-neutral-600 bg-neutral-600" : "border-neutral-600 hover:border-neutral-300"
        }`}
      />
      <div className="min-w-0 flex-1">
        <p className={task.done ? "text-neutral-600 line-through" : "text-neutral-200"}>{task.title}</p>
        {(project || task.due) && (
          <p className="mt-0.5 flex gap-3 text-xs">
            {project && (
              <span className="flex items-center gap-1.5 text-neutral-500">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: project.color }} />
                {project.name}
              </span>
            )}
            {task.due && !task.done && <span className={dueTone(task.due)}>{dueLabel(task.due)}</span>}
          </p>
        )}
      </div>
      <div className="flex gap-3 text-xs text-neutral-600 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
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
    </li>
  );
}
