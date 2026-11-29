"use client";

import { useEffect, useRef, useState } from "react";
import { AtSign, Search, X, Loader2, Check } from "lucide-react";
import DoctorAvatar from "@/components/ui/DoctorAvatar";
import { searchDoctorsForTag, type TaggableDoctor } from "@/app/actions/doctorPosts";

export type PickedTag = { id: string; name: string; nameAr: string; logoUrl?: string | null; specialtyId?: string };

export default function DoctorTagPicker({
  locale,
  value,
  onChange,
  max = 10,
  tone = "dark",
}: {
  locale: string;
  value: PickedTag[];
  onChange: (tags: PickedTag[]) => void;
  max?: number;
  /** "glass" for use on top of story media. */
  tone?: "dark" | "glass";
}) {
  const ar = locale === "ar";
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<TaggableDoctor[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    const t = window.setTimeout(async () => {
      const r = await searchDoctorsForTag(q);
      setResults(r);
      setLoading(false);
    }, 250);
    return () => window.clearTimeout(t);
  }, [q, open]);

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 60);
  }, [open]);

  const selected = new Set(value.map((v) => v.id));

  function toggle(d: TaggableDoctor) {
    if (selected.has(d.id)) onChange(value.filter((v) => v.id !== d.id));
    else if (value.length < max) onChange([...value, { id: d.id, name: d.name, nameAr: d.nameAr, logoUrl: d.logoUrl, specialtyId: d.specialtyId }]);
  }

  const surface = tone === "glass"
    ? { background: "rgba(15,18,30,.82)", border: "1px solid rgba(255,255,255,.12)", backdropFilter: "blur(16px)" }
    : { background: "#121726", border: "1px solid rgba(255,255,255,.09)" };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {value.map((t) => (
          <span key={t.id} className="flex items-center gap-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 ps-2.5 pe-1 py-1 text-xs font-semibold text-indigo-100">
            <AtSign size={11} className="opacity-70" />
            {ar ? t.nameAr : t.name}
            <button type="button" onClick={() => onChange(value.filter((v) => v.id !== t.id))}
              className="flex h-4 w-4 items-center justify-center rounded-full hover:bg-white/15" aria-label={ar ? "إزالة" : "Remove"}>
              <X size={10} />
            </button>
          </span>
        ))}
        <button type="button" onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/6 px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/12">
          <AtSign size={12} />
          {value.length ? (ar ? "إضافة طبيب" : "Add doctor") : (ar ? "الإشارة إلى طبيب" : "Tag a doctor")}
        </button>
      </div>

      {open && (
        <div className="overflow-hidden rounded-2xl shadow-2xl" style={surface}>
          <div className="flex items-center gap-2 px-3 py-2.5" style={{ borderBottom: "1px solid rgba(255,255,255,.07)" }}>
            <Search size={14} className="text-white/40" />
            <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)}
              placeholder={ar ? "ابحث باسم الطبيب..." : "Search doctors..."}
              className="flex-1 bg-transparent text-sm text-white placeholder:text-white/30 outline-none" />
            {loading && <Loader2 size={14} className="animate-spin text-white/40" />}
            <button type="button" onClick={() => setOpen(false)} className="text-white/40 hover:text-white"><X size={15} /></button>
          </div>
          <div className="max-h-56 overflow-y-auto no-scrollbar">
            {!loading && results.length === 0 && (
              <p className="px-4 py-5 text-center text-xs text-white/35">{ar ? "لا توجد نتائج" : "No results"}</p>
            )}
            {results.map((d) => {
              const on = selected.has(d.id);
              return (
                <button key={d.id} type="button" onClick={() => toggle(d)}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-start transition hover:bg-white/5">
                  <DoctorAvatar logoUrl={d.logoUrl} specialtyId={d.specialtyId} size="sm" round />
                  <span className="flex-1 min-w-0">
                    <span className="block truncate text-sm font-semibold text-white">{ar ? d.nameAr : d.name}</span>
                    <span className="block truncate text-[11px] text-white/40">{d.specialtyAr}</span>
                  </span>
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full border transition ${on ? "border-indigo-400 bg-indigo-500 text-white" : "border-white/20"}`}>
                    {on && <Check size={12} />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
