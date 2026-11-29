"use client";

import { useEffect, useState } from "react";
import DoctorAvatar from "@/components/ui/DoctorAvatar";
import StoryViewer from "./StoryViewer";
import type { StoryFeedDoctor } from "@/app/actions/doctorStories";

const SEEN_KEY = "tabibee.seenStories";

function readSeen(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || "{}");
  } catch {
    return {};
  }
}

export default function DoctorStoriesRow({
  doctors,
  locale,
  profileBase,
}: {
  doctors: StoryFeedDoctor[];
  locale: string;
  profileBase?: string;
}) {
  const ar = locale === "ar";
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [seen, setSeen] = useState<Record<string, number>>({});
  const [seenAtLoad, setSeenAtLoad] = useState<Record<string, number>>({});

  useEffect(() => {
    const s = readSeen();
    setSeen(s);
    setSeenAtLoad(s);
  }, []);

  if (doctors.length === 0) return null;

  // Unseen first; sorted from the load-time snapshot so indices stay put while viewing.
  const ordered = [...doctors].sort((a, b) => Number(!!seenAtLoad[a.id]) - Number(!!seenAtLoad[b.id]));

  function markSeen(id: string) {
    setSeen((prev) => {
      const next = { ...prev, [id]: Date.now() };
      // Seen marks only matter for a day — stories expire after 24h.
      const cutoff = Date.now() - 86_400_000;
      for (const k of Object.keys(next)) if (next[k] < cutoff) delete next[k];
      try { localStorage.setItem(SEEN_KEY, JSON.stringify(next)); } catch { /* storage full */ }
      return next;
    });
  }

  const current = viewerIndex != null ? ordered[viewerIndex] : null;

  return (
    <>
      <div className="no-scrollbar overflow-x-auto overscroll-x-contain" style={{ borderBottom: "1px solid var(--border)" }}>
        <div className="flex gap-3.5 px-4 py-4 min-w-min">
          {ordered.map((doc, i) => {
            const label = (ar ? doc.nameAr : doc.name).replace(/^(د\.|Dr\.?)\s*/i, "").split(" ")[0];
            const isSeen = !!seen[doc.id];
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => setViewerIndex(i)}
                className="group flex w-[74px] shrink-0 flex-col items-center gap-1.5 transition active:scale-95"
              >
                <span
                  className={`rounded-full p-[2.5px] transition group-hover:scale-105 ${isSeen ? "" : "story-ring"}`}
                  style={isSeen ? { background: "rgba(148,163,184,.35)" } : undefined}
                >
                  <span className="block rounded-full p-[2.5px]" style={{ background: "var(--bg-root)" }}>
                    <span className="block h-[62px] w-[62px] overflow-hidden rounded-full [&>div]:h-full [&>div]:w-full [&>div]:rounded-full">
                      <DoctorAvatar logoUrl={doc.logoUrl} specialtyId={doc.specialtyId} size="lg" round />
                    </span>
                  </span>
                </span>
                <span
                  className="w-full truncate text-center text-[11px] leading-tight"
                  style={{ color: isSeen ? "var(--text-3)" : "var(--text-2)", fontWeight: isSeen ? 400 : 600 }}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {current && (
        <StoryViewer
          key={current.id}
          doctor={current}
          locale={locale}
          profileBase={profileBase}
          onSeen={() => markSeen(current.id)}
          onClose={() => setViewerIndex(null)}
          onFinished={() => {
            markSeen(current.id);
            setViewerIndex((i) => (i != null && i < ordered.length - 1 ? i + 1 : null));
          }}
        />
      )}
    </>
  );
}
