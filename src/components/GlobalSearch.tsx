"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { StatusBadge } from "@/components/Badges";
import type { TaskSummary } from "@/lib/types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

// A quick-search box in the sidebar: type a couple of characters and see
// the top matching tasks (by title/description) without leaving whatever
// page you're on. "See all results" hands off to the full All Tasks list
// (same /api/tasks endpoint, just without the small `limit`), for when the
// dropdown's handful of matches isn't enough.
export default function GlobalSearch({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  const shouldFetch = debounced.length >= 2;
  const { data: results, isLoading } = useSWR<TaskSummary[]>(
    shouldFetch ? `/api/tasks?search=${encodeURIComponent(debounced)}&limit=6` : null,
    fetcher
  );

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function goToResults() {
    const q = query.trim();
    if (!q) return;
    setOpen(false);
    router.push(`/tasks?search=${encodeURIComponent(q)}`);
    onNavigate?.();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") goToResults();
    if (e.key === "Escape") setOpen(false);
  }

  return (
    <div className="relative px-1" ref={wrapperRef}>
      <div className="relative">
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
        >
          <circle cx="11" cy="11" r="7" />
          <path strokeLinecap="round" d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => query && setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search tasks…"
          className="input py-1.5 pl-8 text-sm"
        />
      </div>

      {open && shouldFetch && (
        <div className="absolute left-1 right-1 z-50 mt-1 animate-slide-up rounded-lg border border-slate-200/80 bg-white shadow-popover">
          {isLoading ? (
            <p className="px-3 py-3 text-xs text-slate-400">Searching…</p>
          ) : !results || results.length === 0 ? (
            <p className="px-3 py-3 text-xs text-slate-400">No matching tasks.</p>
          ) : (
            <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto py-1">
              {results.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/tasks/${t.id}`}
                    onClick={() => {
                      setOpen(false);
                      setQuery("");
                      onNavigate?.();
                    }}
                    className="block px-3 py-2 hover:bg-slate-50"
                  >
                    <p className="truncate text-sm font-medium text-slate-800">{t.title}</p>
                    <div className="mt-0.5">
                      <StatusBadge status={t.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <button
            onClick={goToResults}
            className="block w-full border-t border-slate-100 px-3 py-2 text-left text-xs font-medium text-brand-600 hover:bg-slate-50"
          >
            See all results for &ldquo;{query}&rdquo;
          </button>
        </div>
      )}
    </div>
  );
}
