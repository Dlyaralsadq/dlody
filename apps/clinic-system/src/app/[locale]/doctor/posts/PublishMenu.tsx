"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Plus, Image as ImageIcon, Sparkles, PenLine } from "lucide-react";
import type { DoctorPostsClientHandle } from "./DoctorPostsClient";
import type { DoctorStoryManagerHandle } from "@/components/doctor/DoctorStoryManager";

export default function PublishMenu({
  locale,
  postsRef,
  storyRef,
}: {
  locale: string;
  postsRef: RefObject<DoctorPostsClientHandle | null>;
  storyRef: RefObject<DoctorStoryManagerHandle | null>;
}) {
  const ar = locale === "ar";
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-bold text-white hover:opacity-90 transition shadow-lg shadow-indigo-950/50"
      >
        <Plus size={16} className={`transition-transform duration-200 ${open ? "rotate-45" : ""}`} />
        {ar ? "نشر" : "Publish"}
      </button>

      {open && (
        <div className="absolute end-0 z-30 mt-2 w-56 overflow-hidden rounded-2xl shadow-2xl"
          style={{ background: "var(--bg-surface)", border: "1px solid var(--border)" }}>

          {/* Post option */}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              postsRef.current?.openNewPost();
            }}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-start hover:bg-white/5 transition"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-500/20">
              <PenLine size={16} className="text-indigo-300" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-white">
                {ar ? "منشور جديد" : "New post"}
              </span>
              <span className="block text-[11px] text-white/35 mt-0.5">
                {ar ? "نصيحة · إعلان · تحديث · عام" : "Tip · Announcement · Update · General"}
              </span>
            </span>
          </button>

          <div className="mx-4 border-t border-white/6" />

          {/* Story option */}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              storyRef.current?.openNewStory();
            }}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-start hover:bg-white/5 transition"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 border border-violet-500/20">
              <Sparkles size={16} className="text-violet-300" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-white">
                {ar ? "قصة جديدة" : "New story"}
              </span>
              <span className="block text-[11px] text-white/35 mt-0.5">
                {ar ? "تختفي بعد 24 ساعة" : "Disappears after 24 hours"}
              </span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
