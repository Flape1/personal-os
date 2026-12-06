"use client";

import { useState } from "react";
import { uid } from "@/lib/store";
import { useProjects, useTasks } from "@/lib/data";
import { todayKey } from "@/lib/date";
import ProjectMark from "./ProjectMark";
import DatePicker from "./ui/DatePicker";
import Select from "./ui/Select";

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

  return (
    <form onSubmit={submit} className="border-b border-line pb-3 focus-within:border-faint">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={pinToday ? "What must get done today?" : "Add a task or assignment…"}
        className="w-full bg-transparent py-2 text-fg outline-none placeholder:text-faint"
      />
      <div className="flex flex-wrap items-center gap-4">
        <Select
          value={projectId}
          onChange={setProjectId}
          ariaLabel="Project"
          options={[
            { value: "", label: "No project" },
            ...projects.map((p) => ({
              value: p.id,
              label: p.name,
              leading: <ProjectMark project={p} />,
            })),
          ]}
        />
        <DatePicker value={due} onChange={setDue} ariaLabel="Due date" />
        <button type="submit" className="ml-auto text-sm text-muted hover:text-fg">
          Add ↵
        </button>
      </div>
    </form>
  );
}
