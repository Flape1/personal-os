"use client";

import { useStore } from "./store";

export type Project = { id: string; name: string; color: string };

export type Task = {
  id: string;
  title: string;
  done: boolean;
  projectId: string | null;
  due: string | null; // YYYY-MM-DD
  today: string | null; // YYYY-MM-DD when pinned to "Today's focus"
  createdAt: number;
  doneAt: number | null;
};

export type Note = { id: string; title: string; body: string; updatedAt: number };

export type FocusSession = { date: string; minutes: number; taskId: string | null };

export const DEFAULT_PROJECTS: Project[] = [
  { id: "uni", name: "University", color: "#f59e0b" },
  { id: "p1", name: "Project A", color: "#38bdf8" },
  { id: "p2", name: "Project B", color: "#a78bfa" },
];

export const useTasks = () => useStore<Task[]>("os.tasks", []);
export const useNotes = () => useStore<Note[]>("os.notes", []);
export const useProjects = () => useStore<Project[]>("os.projects", DEFAULT_PROJECTS);
export const useFocus = () => useStore<FocusSession[]>("os.focus", []);
