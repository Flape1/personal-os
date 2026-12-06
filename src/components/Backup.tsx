"use client";

import { useRef, useSyncExternalStore } from "react";
import { EVENT } from "@/lib/store";

const KEYS = ["os.tasks", "os.notes", "os.projects", "os.focus", "os.reflections", "os.courses"];
const MARK = "os.lastBackup";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

const snapshot = () => KEYS.map((k) => localStorage.getItem(k) ?? "").join("\u0000");

/** Floating "Save backup" button that appears whenever data changed since the last backup file. */
export default function Backup() {
  const current = useSyncExternalStore(subscribe, snapshot, () => "");
  const saved = useSyncExternalStore(subscribe, () => localStorage.getItem(MARK) ?? "", () => "");
  const fileRef = useRef<HTMLInputElement>(null);

  const hasData = current.replace(/\u0000/g, "").length > 0;
  const dirty = hasData && current !== saved;

  function save() {
    const data: Record<string, unknown> = {};
    for (const k of KEYS) {
      const v = localStorage.getItem(k);
      if (v != null) data[k] = JSON.parse(v);
    }
    const blob = new Blob([JSON.stringify({ app: "os", version: 1, savedAt: new Date().toISOString(), data }, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `os-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    localStorage.setItem(MARK, snapshot());
    window.dispatchEvent(new Event(EVENT));
  }

  async function restore(file: File) {
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed?.app !== "os" || typeof parsed.data !== "object") throw new Error();
      if (!confirm("Replace everything here with this backup?")) return;
      for (const k of KEYS) {
        if (k in parsed.data) localStorage.setItem(k, JSON.stringify(parsed.data[k]));
        else localStorage.removeItem(k);
      }
      localStorage.setItem(MARK, snapshot());
      window.dispatchEvent(new Event(EVENT));
    } catch {
      alert("That file isn't an OS backup.");
    }
  }

  return (
    <>
      <footer className="mt-24 flex justify-center gap-6 text-xs text-neutral-700">
        <button onClick={save} className="hover:text-neutral-400">Save backup</button>
        <button onClick={() => fileRef.current?.click()} className="hover:text-neutral-400">Restore backup</button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) restore(f);
            e.target.value = "";
          }}
        />
      </footer>
      {dirty && (
        <button
          onClick={save}
          className="fixed bottom-6 right-6 rounded-full border border-neutral-700 bg-neutral-900 px-4 py-2 text-sm text-neutral-200 shadow-lg transition hover:border-neutral-500"
        >
          Save backup
        </button>
      )}
    </>
  );
}
