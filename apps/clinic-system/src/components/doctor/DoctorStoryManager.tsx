"use client";

import { useRef, useState, useEffect, forwardRef, useImperativeHandle } from "react";
import {
  Plus, Trash2, Loader2, X, Image as ImageIcon, Type, AtSign, CalendarCheck,
  AlignVerticalJustifyStart, AlignVerticalJustifyCenter, AlignVerticalJustifyEnd, Send, Clock,
} from "lucide-react";
import { useRouter } from "next/navigation";
import MediaEditor from "@/components/media/MediaEditor";
import DoctorTagPicker, { type PickedTag } from "@/components/doctor/DoctorTagPicker";
import {
  createDoctorStory,
  deleteDoctorStory,
  uploadDoctorStoryMedia,
  type DoctorStoryItem,
} from "@/app/actions/doctorStories";
import {
  DEFAULT_STORY_STYLE, STORY_GRADIENTS, STORY_TEXT_COLORS, captionBoxStyle, parseStoryStyle,
  type StoryStyle,
} from "@/lib/storyStyle";
import { listRowStyle, listTileStyle } from "@/components/layout/AppNavRow";

export interface DoctorStoryManagerHandle {
  openNewStory: () => void;
}

type Mode = "media" | "text";

const DoctorStoryManager = forwardRef<
  DoctorStoryManagerHandle,
  {
    locale: string;
    initialStories: DoctorStoryItem[];
    hideTrigger?: boolean;
  }
>(function DoctorStoryManager({ locale, initialStories, hideTrigger = false }, ref) {
  const ar = locale === "ar";
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [stories, setStories] = useState(initialStories);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("media");
  const [caption, setCaption] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaType, setMediaType] = useState<"image" | "video" | null>(null);
  const [style, setStyle] = useState<StoryStyle>({ ...DEFAULT_STORY_STYLE, gradient: 0 });
  const [tags, setTags] = useState<PickedTag[]>([]);
  const [showTags, setShowTags] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editorFile, setEditorFile] = useState<File | null>(null);

  useImperativeHandle(ref, () => ({ openNewStory: () => openStudio() }));

  useEffect(() => { setStories(initialStories); }, [initialStories]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  function openStudio(m: Mode = "media") {
    setMode(m);
    setOpen(true);
  }

  function reset() {
    setOpen(false);
    setMode("media");
    setCaption("");
    setMediaUrl("");
    setMediaType(null);
    setStyle({ ...DEFAULT_STORY_STYLE, gradient: 0 });
    setTags([]);
    setShowTags(false);
    setError("");
    if (fileRef.current) fileRef.current.value = "";
  }

  function patch(p: Partial<StoryStyle>) {
    setStyle((s) => ({ ...s, ...p }));
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setMode("media");
    const isImage = file.type.startsWith("image/") || /\.(jpe?g|png|webp|gif)$/i.test(file.name);
    if (isImage) { setEditorFile(file); return; }
    await uploadFile(file);
  }

  async function uploadFile(file: File) {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const data = await uploadDoctorStoryMedia(formData);
      if (!data.success) {
        const errMap: Record<string, string> = {
          file_too_large: ar ? "الملف كبير جداً" : "File too large",
          invalid_type: ar ? "نوع الملف غير مدعوم" : "Unsupported file type",
          unauthorized: ar ? "غير مصرّح" : "Unauthorized",
          upload_failed: ar ? "فشل الرفع" : "Upload failed",
        };
        setError(errMap[data.error ?? ""] ?? (ar ? "فشل الرفع" : "Upload failed"));
      } else {
        setMediaUrl(data.url!);
        setMediaType(data.mediaType!);
      }
    } catch {
      setError(ar ? "فشل رفع الملف" : "Upload failed");
    }
    setUploading(false);
  }

  const canPublish = mode === "text" ? caption.trim().length > 0 : !!mediaUrl && !uploading;

  async function publish() {
    if (!canPublish) return;
    setBusy(true);
    setError("");
    const r = await createDoctorStory({
      mediaUrl: mode === "text" ? "" : mediaUrl,
      mediaType: mode === "text" ? "text" : mediaType!,
      caption,
      taggedDoctorIds: tags.map((t) => t.id),
      style,
    });
    setBusy(false);
    if (r.success) {
      reset();
      router.refresh();
    } else {
      setError(ar ? "فشل نشر القصة" : "Failed to publish story");
    }
  }

  async function handleDelete(id: string) {
    if (!confirm(ar ? "حذف هذه القصة؟" : "Delete this story?")) return;
    setBusy(true);
    const r = await deleteDoctorStory(id);
    if (r.success) {
      setStories((prev) => prev.filter((s) => s.id !== id));
      router.refresh();
    }
    setBusy(false);
  }

  const justify = style.position === "top" ? "justify-start pt-28" : style.position === "center" ? "justify-center" : "justify-end pb-36";
  const hasCanvas = mode === "text" || !!mediaUrl;

  return (
    <div className="space-y-3">
      {/* ── Active stories ── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white">{ar ? "قصصك" : "Your stories"}</h2>
          <p className="text-xs text-white/40 mt-0.5">{ar ? "تظهر للمرضى 24 ساعة" : "Visible to patients for 24 hours"}</p>
        </div>
      </div>
      <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
        {!hideTrigger && (
          <button type="button" onClick={() => openStudio()}
            className="group relative flex h-40 w-[92px] shrink-0 flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-dashed border-white/15 bg-white/[.03] transition hover:border-violet-400/50 hover:bg-violet-500/5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-900/40 transition group-hover:scale-110">
              <Plus size={20} />
            </span>
            <span className="text-[11px] font-semibold text-white/60">{ar ? "قصة جديدة" : "New story"}</span>
          </button>
        )}
        {stories.map((story) => {
          const st = parseStoryStyle(story.style);
          const hoursLeft = Math.max(0, Math.ceil((new Date(story.expiresAt).getTime() - Date.now()) / 3_600_000));
          return (
            <div key={story.id} className="relative h-40 w-[92px] shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-black">
              {story.mediaType === "text" ? (
                <div className="flex h-full w-full items-center justify-center p-2 text-center text-[10px] font-bold leading-snug"
                  style={{ background: STORY_GRADIENTS[st.gradient ?? 0], color: st.textColor }}>
                  <span className="line-clamp-5">{story.caption}</span>
                </div>
              ) : story.mediaType === "video" ? (
                <video src={story.mediaUrl} muted playsInline className="h-full w-full object-cover" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={story.mediaUrl} alt="" className="h-full w-full object-cover" />
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/75 to-transparent" />
              <span className="absolute bottom-1.5 start-2 flex items-center gap-1 text-[10px] font-semibold text-white/85">
                <Clock size={10} />{hoursLeft}{ar ? "س" : "h"}
              </span>
              <button type="button" disabled={busy} onClick={() => handleDelete(story.id)}
                className="absolute top-1.5 end-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white/90 backdrop-blur transition hover:bg-rose-600"
                aria-label={ar ? "حذف" : "Delete"}>
                <Trash2 size={12} />
              </button>
            </div>
          );
        })}
      </div>

      <input ref={fileRef} type="file" className="hidden"
        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
        onChange={handleFileChange} />

      {/* ── Story studio ── */}
      {open && (
        <div className="theme-fixed-dark fixed inset-0 z-[9000] flex items-center justify-center bg-black" dir={ar ? "rtl" : "ltr"}>
          <div className="relative h-full w-full overflow-hidden sm:h-[min(94dvh,880px)] sm:w-auto sm:aspect-[9/16] sm:rounded-[28px]"
            style={{ background: mode === "text" ? STORY_GRADIENTS[style.gradient ?? 0] : "#000" }}>

            {/* Canvas */}
            {mode === "media" && mediaUrl && (
              mediaType === "video" ? (
                <video src={mediaUrl} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-contain" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaUrl} alt="" className="absolute inset-0 h-full w-full object-contain" />
              )
            )}

            {/* Empty state: choose source */}
            {!hasCanvas && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8"
                style={{ background: "radial-gradient(circle at 50% 30%, rgba(139,92,246,.25), transparent 60%)" }}>
                {uploading ? (
                  <>
                    <Loader2 size={34} className="animate-spin text-white/70" />
                    <p className="text-sm text-white/60">{ar ? "جاري رفع الملف..." : "Uploading..."}</p>
                  </>
                ) : (
                  <>
                    <p className="mb-2 text-lg font-black text-white">{ar ? "أنشئ قصة" : "Create a story"}</p>
                    <button type="button" onClick={() => fileRef.current?.click()} style={{ ...listRowStyle, maxWidth: 320 }}>
                      <span style={listTileStyle}><ImageIcon className="h-[18px] w-[18px]" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>{ar ? "صورة أو فيديو" : "Photo or video"}</span>
                        <span className="block text-xs" style={{ color: "var(--text-3)" }}>{ar ? "من المعرض أو الكاميرا" : "From gallery or camera"}</span>
                      </span>
                    </button>
                    <button type="button" onClick={() => setMode("text")} style={{ ...listRowStyle, maxWidth: 320 }}>
                      <span style={listTileStyle}><Type className="h-[18px] w-[18px]" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>{ar ? "قصة نصية" : "Text story"}</span>
                        <span className="block text-xs" style={{ color: "var(--text-3)" }}>{ar ? "نصيحة أو إعلان على خلفية ملونة" : "A tip or note on a colored background"}</span>
                      </span>
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Live caption / tags / booking preview */}
            {hasCanvas && (
              <div className={`pointer-events-none absolute inset-0 flex flex-col items-center px-6 ${justify}`}>
                {mode === "text" ? (
                  <textarea value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={500} rows={4}
                    placeholder={ar ? "اكتب نصك هنا..." : "Type something..."}
                    className="pointer-events-auto w-full resize-none bg-transparent text-center outline-none placeholder:text-white/45"
                    style={{ ...captionBoxStyle(style), background: "transparent", padding: 0 }} />
                ) : caption ? (
                  <p className="max-w-full whitespace-pre-wrap text-center" style={captionBoxStyle(style)}>{caption}</p>
                ) : null}
                {tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                    {tags.map((t) => (
                      <span key={t.id} className="rounded-lg bg-white/90 px-2.5 py-1 text-xs font-bold text-slate-900 shadow">@{ar ? t.nameAr : t.name}</span>
                    ))}
                  </div>
                )}
                {style.showBooking && (
                  <span className="mt-3 flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-lg">
                    <CalendarCheck size={14} className="text-indigo-600" />{ar ? "احجز موعداً" : "Book an appointment"}
                  </span>
                )}
              </div>
            )}

            {/* Top bar */}
            <div className="absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/60 to-transparent px-3 pb-8 pt-[max(0.75rem,env(safe-area-inset-top))]">
              <div className="flex items-center gap-2">
                <button type="button" onClick={reset}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur transition hover:bg-black/55" aria-label={ar ? "إغلاق" : "Close"}>
                  <X size={20} />
                </button>
                {hasCanvas && (
                  <div className="ms-auto flex items-center gap-1.5">
                    <ToolButton active={false} label={ar ? "حجم النص" : "Text size"}
                      onClick={() => patch({ size: style.size === "sm" ? "md" : style.size === "md" ? "lg" : "sm" })}>
                      <span className="text-sm font-black">{style.size === "sm" ? "Aa" : style.size === "md" ? "AA" : "A"}</span>
                    </ToolButton>
                    {mode === "media" && (
                      <ToolButton active={style.captionBg !== "none"} label={ar ? "خلفية النص" : "Caption background"}
                        onClick={() => patch({ captionBg: style.captionBg === "none" ? "dark" : style.captionBg === "dark" ? "light" : style.captionBg === "light" ? "brand" : "none" })}>
                        <Type size={17} />
                      </ToolButton>
                    )}
                    <ToolButton active={false} label={ar ? "موضع النص" : "Text position"}
                      onClick={() => patch({ position: style.position === "bottom" ? "center" : style.position === "center" ? "top" : "bottom" })}>
                      {style.position === "top" ? <AlignVerticalJustifyStart size={17} /> : style.position === "center" ? <AlignVerticalJustifyCenter size={17} /> : <AlignVerticalJustifyEnd size={17} />}
                    </ToolButton>
                    <ToolButton active={showTags || tags.length > 0} label={ar ? "الإشارة لطبيب" : "Tag a doctor"} onClick={() => setShowTags((v) => !v)}>
                      <AtSign size={17} />
                    </ToolButton>
                    <ToolButton active={!!style.showBooking} label={ar ? "زر الحجز" : "Booking button"} onClick={() => patch({ showBooking: !style.showBooking })}>
                      <CalendarCheck size={17} />
                    </ToolButton>
                  </div>
                )}
              </div>

              {hasCanvas && (
                <div className="mt-3 flex items-center justify-center gap-2">
                  {STORY_TEXT_COLORS.map((c) => (
                    <button key={c} type="button" onClick={() => patch({ textColor: c })} aria-label={c}
                      className={`h-6 w-6 rounded-full border-2 transition ${style.textColor === c ? "scale-125 border-white" : "border-white/40"}`}
                      style={{ background: c }} />
                  ))}
                </div>
              )}

              {showTags && (
                <div className="mt-3">
                  <DoctorTagPicker locale={locale} value={tags} onChange={setTags} tone="glass" />
                </div>
              )}
            </div>

            {/* Bottom bar */}
            {hasCanvas && (
              <div className="absolute inset-x-0 bottom-0 z-20 space-y-3 bg-gradient-to-t from-black/70 to-transparent px-3 pt-10 pb-[max(1rem,env(safe-area-inset-bottom))]">
                {mode === "text" && (
                  <div className="no-scrollbar flex justify-center gap-2 overflow-x-auto">
                    {STORY_GRADIENTS.map((g, i) => (
                      <button key={i} type="button" onClick={() => patch({ gradient: i })}
                        className={`h-8 w-8 shrink-0 rounded-full border-2 transition ${style.gradient === i ? "scale-110 border-white" : "border-white/30"}`}
                        style={{ background: g }} aria-label={`bg ${i + 1}`} />
                    ))}
                  </div>
                )}
                {error && <p className="text-center text-xs text-rose-300">{error}</p>}
                <div className="flex items-center gap-2">
                  {mode === "media" ? (
                    <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={500}
                      placeholder={ar ? "أضف نصاً لقصتك..." : "Add a caption..."}
                      className="min-w-0 flex-1 rounded-full border border-white/20 bg-black/35 px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none backdrop-blur focus:border-white/40" />
                  ) : (
                    <button type="button" onClick={() => fileRef.current?.click()}
                      className="flex h-12 items-center gap-2 rounded-full border border-white/20 bg-black/30 px-4 text-xs font-semibold text-white backdrop-blur">
                      <ImageIcon size={16} />{ar ? "صورة بدلاً" : "Use photo"}
                    </button>
                  )}
                  <button type="button" onClick={publish} disabled={!canPublish || busy}
                    style={{
                      ...listRowStyle,
                      width: "auto",
                      flex: "0 0 auto",
                      background: canPublish ? "linear-gradient(180deg, #38bdf8, #0284c7)" : "rgba(255,255,255,.12)",
                      color: "#fff",
                      border: "none",
                      opacity: canPublish ? 1 : 0.5,
                    }}>
                    <span style={{ ...listTileStyle, background: "rgba(255,255,255,0.18)", color: "#fff", border: "none" }}>
                      {busy ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <Send className="h-[18px] w-[18px]" />}
                    </span>
                    <span className="text-[15px] font-semibold">{ar ? "نشر القصة" : "Share"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {editorFile && (
        <MediaEditor
          file={editorFile}
          locale={locale}
          onCancel={() => { setEditorFile(null); if (fileRef.current) fileRef.current.value = ""; }}
          onSkip={(original) => { setEditorFile(null); uploadFile(original); }}
          onApply={(edited) => { setEditorFile(null); uploadFile(edited); }}
        />
      )}
    </div>
  );
});

function ToolButton({ active, label, onClick, children }: { active: boolean; label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label}
      className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur transition ${active ? "bg-white text-slate-900" : "bg-black/35 text-white hover:bg-black/55"}`}>
      {children}
    </button>
  );
}

export default DoctorStoryManager;
