"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X, Volume2, VolumeX, Pause } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ar as arLocale, enUS } from "date-fns/locale";
import DoctorAvatar from "@/components/ui/DoctorAvatar";
import {
  getDoctorStoriesForViewer,
  type StoryFeedDoctor,
  type DoctorStoryItem,
} from "@/app/actions/doctorStories";
import { CalendarCheck } from "lucide-react";
import { STORY_GRADIENTS, captionBoxStyle, parseStoryStyle } from "@/lib/storyStyle";

type Tag = { id: string; name: string; nameAr: string };
function parseTags(raw: string | null | undefined): Tag[] {
  if (!raw) return [];
  try { const v = JSON.parse(raw); return Array.isArray(v) ? v : []; } catch { return []; }
}

const IMAGE_SLIDE_MS = 6000;
const TAP_MS = 220;

export default function StoryViewer({
  doctor,
  locale,
  onClose,
  onSeen,
  onFinished,
  profileBase,
}: {
  doctor: StoryFeedDoctor;
  locale: string;
  /** Prefix for doctor profile links; the doctor id is appended. */
  profileBase?: string;
  onClose: () => void;
  /** Called once the stories have loaded and are being shown. */
  onSeen?: () => void;
  /** Called after the last story; defaults to closing. */
  onFinished?: () => void;
}) {
  const ar = locale === "ar";
  const base = profileBase ?? `/${locale}/patient/doctor/`;
  const [stories, setStories] = useState<DoctorStoryItem[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [dragY, setDragY] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const press = useRef<{ t: number; x: number; y: number } | null>(null);
  const finish = onFinished ?? onClose;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const res = await getDoctorStoriesForViewer(doctor.id);
      if (cancelled) return;
      if (res.success && res.stories?.length) {
        setStories(res.stories);
        onSeen?.();
      } else {
        onClose();
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctor.id]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const goNext = useCallback(() => {
    setProgress(0);
    setIndex((i) => {
      if (i >= stories.length - 1) {
        window.setTimeout(finish, 0);
        return i;
      }
      return i + 1;
    });
  }, [stories.length, finish]);

  const goPrev = useCallback(() => {
    setProgress(0);
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  useEffect(() => {
    setProgress(0);
  }, [index]);

  const current = stories[index];
  const isVideo = current?.mediaType === "video";
  const isText = current?.mediaType === "text";
  const st = parseStoryStyle(current?.style);
  const tags = parseTags(current?.taggedDoctors);

  useEffect(() => {
    if (loading || stories.length === 0 || isVideo || paused) return;
    const tick = 50;
    const id = window.setInterval(() => {
      setProgress((p) => {
        const next = p + (tick / IMAGE_SLIDE_MS) * 100;
        if (next >= 100) {
          window.setTimeout(goNext, 0);
          return 100;
        }
        return next;
      });
    }, tick);
    return () => window.clearInterval(id);
  }, [loading, stories.length, index, goNext, isVideo, paused]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (paused) v.pause();
    else v.play().catch(() => {});
  }, [paused, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === " ") { e.preventDefault(); setPaused((p) => !p); }
      if (e.key === "ArrowRight") (ar ? goPrev : goNext)();
      if (e.key === "ArrowLeft") (ar ? goNext : goPrev)();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, goNext, goPrev, ar]);

  function handleVideoTimeUpdate() {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    setProgress((v.currentTime / v.duration) * 100);
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    press.current = { t: Date.now(), x: e.clientX, y: e.clientY };
    setPaused(true);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!press.current) return;
    const dy = e.clientY - press.current.y;
    setDragY(dy > 0 ? dy : 0);
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const p = press.current;
    press.current = null;
    setPaused(false);
    if (!p) return;
    if (dragY > 110) { setDragY(0); onClose(); return; }
    setDragY(0);
    const quick = Date.now() - p.t < TAP_MS && Math.abs(e.clientX - p.x) < 12;
    if (!quick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const onRightHalf = e.clientX - rect.left > rect.width * 0.4;
    // Tapping the reading-forward side advances (left side in RTL, right in LTR).
    const forward = ar ? !onRightHalf : onRightHalf;
    (forward ? goNext : goPrev)();
  }

  const timeAgo = current
    ? formatDistanceToNow(new Date(current.createdAt), { addSuffix: false, locale: ar ? arLocale : enUS })
    : "";

  return (
    <div
      className="theme-fixed-dark fixed inset-0 z-[10000] flex items-center justify-center bg-black"
      dir={ar ? "rtl" : "ltr"}
      role="dialog"
      aria-modal
    >
      {/* Blurred backdrop from the current media (desktop margins) */}
      {current && !isVideo && !isText && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`bg-${current.id}`}
          src={current.mediaUrl}
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-3xl"
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-black/40" />

      <button
        type="button"
        onClick={onClose}
        className="absolute top-5 end-5 z-30 hidden h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20 sm:flex"
        aria-label={ar ? "إغلاق" : "Close"}
      >
        <X size={20} />
      </button>

      {/* Story frame */}
      <div
        className="story-in relative h-full w-full overflow-hidden bg-black sm:h-[min(92dvh,860px)] sm:w-auto sm:aspect-[9/16] sm:rounded-[28px] sm:shadow-[0_30px_80px_-20px_rgba(0,0,0,.8)]"
        style={{
          transform: dragY ? `translateY(${dragY}px) scale(${1 - Math.min(dragY, 300) / 1500})` : undefined,
          transition: dragY ? "none" : "transform .25s ease",
          opacity: dragY ? 1 - Math.min(dragY, 300) / 600 : 1,
        }}
      >
        {/* Media */}
        <div className="absolute inset-0 flex items-center justify-center">
          {loading || !current ? (
            <div className="h-9 w-9 rounded-full border-2 border-white/25 border-t-white animate-spin" />
          ) : isText ? (
            <div key={current.id} className="story-in absolute inset-0" style={{ background: STORY_GRADIENTS[st.gradient ?? 0] }} />
          ) : isVideo ? (
            <video
              key={current.id}
              ref={videoRef}
              src={current.mediaUrl}
              className="h-full w-full object-contain"
              autoPlay
              muted={muted}
              playsInline
              onTimeUpdate={handleVideoTimeUpdate}
              onEnded={goNext}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={current.id}
              src={current.mediaUrl}
              alt=""
              draggable={false}
              className="story-in h-full w-full select-none object-contain"
            />
          )}
        </div>

        {/* Gesture layer */}
        <div
          className="absolute inset-0 z-10 touch-none select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { press.current = null; setPaused(false); setDragY(0); }}
          onContextMenu={(e) => e.preventDefault()}
        />

        {/* Top gradient + progress + header */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-36 bg-gradient-to-b from-black/70 via-black/25 to-transparent" />
        <div className="absolute inset-x-0 top-0 z-20 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="flex gap-1">
            {stories.map((s, i) => (
              <div key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
                <div
                  className="h-full rounded-full bg-white"
                  style={{
                    width: i < index ? "100%" : i === index ? `${progress}%` : "0%",
                    transition: i === index ? "width 50ms linear" : "none",
                  }}
                />
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center gap-2.5">
            <Link
              href={`${base}${doctor.id}`}
              onClick={onClose}
              className="flex min-w-0 items-center gap-2.5"
            >
              <span className="rounded-full p-[2px] story-ring">
                <span className="block rounded-full p-[1.5px] bg-black">
                  <DoctorAvatar logoUrl={doctor.logoUrl} specialtyId={doctor.specialtyId} size="sm" round />
                </span>
              </span>
              <span className="truncate text-sm font-bold text-white drop-shadow">
                {ar ? doctor.nameAr : doctor.name}
              </span>
            </Link>
            {timeAgo && <span className="shrink-0 text-xs text-white/60">{timeAgo}</span>}
            <div className="ms-auto flex shrink-0 items-center gap-1">
              {paused && <Pause size={16} className="me-1 text-white/80" />}
              {isVideo && (
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-white transition hover:bg-white/10"
                  aria-label={ar ? (muted ? "تشغيل الصوت" : "كتم الصوت") : muted ? "Unmute" : "Mute"}
                >
                  {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full text-white transition hover:bg-white/10 sm:hidden"
                aria-label={ar ? "إغلاق" : "Close"}
              >
                <X size={22} />
              </button>
            </div>
          </div>
        </div>

        {/* Caption, tags and booking — laid out by the doctor's chosen style */}
        {current && (current.caption || tags.length > 0 || st.showBooking) && (
          <>
            {!isText && st.position === "bottom" && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-56 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
            )}
            <div
              className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center px-6 ${
                st.position === "top" ? "justify-start pt-28" : st.position === "center" ? "justify-center" : "justify-end pb-[max(2rem,env(safe-area-inset-bottom))]"
              }`}
            >
              {current.caption && (
                <p className="max-w-full whitespace-pre-wrap text-center" style={captionBoxStyle(st)}>{current.caption}</p>
              )}
              {tags.length > 0 && (
                <div className="pointer-events-auto mt-3 flex flex-wrap justify-center gap-1.5">
                  {tags.map((t) => (
                    <Link key={t.id} href={`${base}${t.id}`} onClick={onClose}
                      className="rounded-lg bg-white/90 px-2.5 py-1 text-xs font-bold text-slate-900 shadow transition hover:bg-white">
                      @{ar ? t.nameAr : t.name}
                    </Link>
                  ))}
                </div>
              )}
              {st.showBooking && (
                <Link href={`${base}${doctor.id}`} onClick={onClose}
                  className="pointer-events-auto mt-4 flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-slate-900 shadow-xl transition active:scale-95">
                  <CalendarCheck size={16} className="text-indigo-600" />
                  {ar ? "احجز موعداً" : "Book an appointment"}
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
