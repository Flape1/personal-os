"use client";

import { useState } from "react";
import { useNotes } from "@/lib/data";
import { uid, useHydrated } from "@/lib/store";

export default function NotesPage() {
  const hydrated = useHydrated();
  const [notes, setNotes] = useNotes();
  const [openId, setOpenId] = useState<string | null>(null);

  if (!hydrated) return null;

  const note = notes.find((n) => n.id === openId);

  function create() {
    const id = uid();
    setNotes((p) => [{ id, title: "", body: "", updatedAt: Date.now() }, ...p]);
    setOpenId(id);
  }

  function close() {
    // drop empty notes on the way out
    setNotes((p) => p.filter((n) => n.id !== openId || n.title.trim() || n.body.trim()));
    setOpenId(null);
  }

  if (note) {
    const edit = (patch: { title?: string; body?: string }) =>
      setNotes((p) => p.map((n) => (n.id === note.id ? { ...n, ...patch, updatedAt: Date.now() } : n)));
    return (
      <div>
        <div className="flex justify-between text-sm">
          <button onClick={close} className="text-neutral-500 hover:text-neutral-200">
            ← Notes
          </button>
          <button
            onClick={() => {
              if (!confirm("Delete this note?")) return;
              setNotes((p) => p.filter((n) => n.id !== note.id));
              setOpenId(null);
            }}
            className="text-neutral-600 hover:text-red-400"
          >
            Delete
          </button>
        </div>
        <input
          autoFocus={!note.title}
          value={note.title}
          onChange={(e) => edit({ title: e.target.value })}
          placeholder="Title"
          className="mt-8 w-full bg-transparent text-3xl font-light tracking-tight text-neutral-100 outline-none placeholder:text-neutral-700"
        />
        <textarea
          value={note.body}
          onChange={(e) => edit({ body: e.target.value })}
          placeholder="Write…"
          className="mt-6 min-h-[60vh] w-full resize-none bg-transparent leading-relaxed text-neutral-300 outline-none placeholder:text-neutral-700"
        />
      </div>
    );
  }

  const sorted = [...notes].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl font-light tracking-tight text-neutral-100">Notes</h1>
        <button onClick={create} className="text-sm text-neutral-500 hover:text-neutral-200">
          + New
        </button>
      </div>
      <ul className="mt-10 divide-y divide-neutral-900">
        {sorted.map((n) => (
          <li key={n.id}>
            <button onClick={() => setOpenId(n.id)} className="block w-full py-4 text-left">
              <p className="text-neutral-200">{n.title || "Untitled"}</p>
              <p className="mt-1 truncate text-sm text-neutral-600">
                {new Date(n.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                {n.body && ` · ${n.body.slice(0, 80)}`}
              </p>
            </button>
          </li>
        ))}
      </ul>
      {notes.length === 0 && <p className="text-sm text-neutral-600">No notes yet.</p>}
    </div>
  );
}
