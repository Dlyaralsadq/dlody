"use client";

import { useState, useRef, forwardRef, useImperativeHandle, useEffect, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import {
  Pencil, Trash2, X, Camera, Film, Loader2, Star, Settings,
  Heart, MessageCircle, Bookmark, Lightbulb,
  Megaphone, RefreshCw, Stethoscope, Image as ImageIcon, Video,
  CheckCircle2, AlertCircle, MoreHorizontal, PenLine, Sparkles, Plus, Send,
} from "lucide-react";
import {
  createDoctorPost,
  updateDoctorPost,
  deleteDoctorPost,
  uploadDoctorPostMedia,
} from "@/app/actions/doctorPosts";
import { addComment, getPostComments, type FeedComment } from "@/app/actions/patientSocial";
import { useRouter } from "next/navigation";
import { format, formatDistanceToNow } from "date-fns";
import { ar as arLocale } from "date-fns/locale";
import PostMedia from "@/components/ui/PostMedia";
import DoctorAvatar from "@/components/ui/DoctorAvatar";
import { DoctorRatingBadge } from "@/components/ui/DoctorRatingDisplay";
import type { DoctorRatingStats } from "@/app/actions/doctorRatings";
import MediaEditor from "@/components/media/MediaEditor";
import DoctorTagPicker, { type PickedTag } from "@/components/doctor/DoctorTagPicker";
import ShareDoctorProfileButton from "@/components/doctor/ShareDoctorProfileButton";
import StoryAvatarButton from "@/components/doctor/StoryAvatarButton";
import { listRowStyle, listTileStyle } from "@/components/layout/AppNavRow";

const mediaPickBtn: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 6,
  flex: "1 1 0",
  minWidth: 0,
  padding: "7px 12px",
  borderRadius: 10,
  border: "1px solid var(--border)",
  background: "var(--bg-surface)",
  color: "var(--text-1)",
  fontSize: 13,
  fontWeight: 700,
  lineHeight: 1.2,
};

/* ─── types ─────────────────────────────────────────────────────── */
interface PostRow {
  id: string;
  content: string;
  imageUrl: string | null;
  videoUrl: string | null;
  mediaType: string | null;
  taggedDoctors?: string | null;
  createdAt: Date | string;
  _count: { likes: number; comments: number; savedBy: number };
}

function parsePicked(raw: string | null | undefined): PickedTag[] {
  if (!raw) return [];
  try { const v = JSON.parse(raw); return Array.isArray(v) ? v : []; } catch { return []; }
}

type DoctorProfile = {
  id: string;
  name: string;
  nameAr: string;
  bio: string | null;
  bioAr: string | null;
  logoUrl: string | null;
  specialtyId: string;
  specialtyAr: string;
  specialtyEn: string;
  experienceYears: number | null;
};

type MediaState = {
  imageUrl: string;
  videoUrl: string;
  mediaType: "image" | "video" | null;
  previewName: string;
};

const emptyMedia = (): MediaState => ({
  imageUrl: "",
  videoUrl: "",
  mediaType: null,
  previewName: "",
});

/* ─── post categories ────────────────────────────────────────────── */
const POST_CATEGORIES = [
  {
    id: "tip",
    icon: Lightbulb,
    labelAr: "نصيحة طبية",
    labelEn: "Medical Tip",
    placeholderAr: "شارك نصيحة أو معلومة طبية مفيدة مع مرضاك...",
    placeholderEn: "Share a useful medical tip or health advice...",
    color: "text-amber-300",
    bg: "bg-amber-500/15",
    border: "border-amber-500/40",
    activeBg: "bg-amber-500/20",
  },
  {
    id: "announcement",
    icon: Megaphone,
    labelAr: "إعلان",
    labelEn: "Announcement",
    placeholderAr: "أعلن عن تغيير في مواعيد العيادة أو خبر مهم...",
    placeholderEn: "Announce clinic hours changes or important news...",
    color: "text-blue-300",
    bg: "bg-blue-500/15",
    border: "border-blue-500/40",
    activeBg: "bg-blue-500/20",
  },
  {
    id: "update",
    icon: RefreshCw,
    labelAr: "تحديث",
    labelEn: "Update",
    placeholderAr: "شارك تحديثاً جديداً عن عيادتك أو خدماتك...",
    placeholderEn: "Share a new update about your clinic or services...",
    color: "text-violet-300",
    bg: "bg-violet-500/15",
    border: "border-violet-500/40",
    activeBg: "bg-violet-500/20",
  },
  {
    id: "general",
    icon: Stethoscope,
    labelAr: "عام",
    labelEn: "General",
    placeholderAr: "اكتب ما تريد مشاركته مع مرضاك...",
    placeholderEn: "Write what you'd like to share with your patients...",
    color: "text-emerald-300",
    bg: "bg-emerald-500/15",
    border: "border-emerald-500/40",
    activeBg: "bg-emerald-500/20",
  },
] as const;

type CategoryId = "tip" | "announcement" | "update" | "general";

const MAX_CHARS = 1000;

export interface DoctorPostsClientHandle {
  openNewPost: () => void;
}

/* ─── main component ─────────────────────────────────────────────── */
const DoctorPostsClient = forwardRef<
  DoctorPostsClientHandle,
  {
    locale: string;
    posts: PostRow[];
    doctor: DoctorProfile;
    followerCount: number;
    ratingStats: DoctorRatingStats;
    hasActiveStory?: boolean;
    onNewStory?: () => void;
    afterProfile?: ReactNode;
  }
>(function DoctorPostsClient({ locale, posts: initial, doctor, followerCount, ratingStats, hasActiveStory = false, onNewStory, afterProfile }, ref) {
  const ar = locale === "ar";
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [posts, setPosts] = useState(initial);
  const [publishMenu, setPublishMenu] = useState(false);
  const publishMenuRef = useRef<HTMLDivElement>(null);
  const [showComposer, setShowComposer] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<CategoryId>("general");
  const [media, setMedia] = useState<MediaState>(emptyMedia());
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [editorFile, setEditorFile] = useState<File | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [tags, setTags] = useState<PickedTag[]>([]);
  const [threadPostId, setThreadPostId] = useState<string | null>(null);
  const [thread, setThread] = useState<FeedComment[]>([]);
  const [threadViewerId, setThreadViewerId] = useState("");
  const [threadReply, setThreadReply] = useState<{ id: string; name: string } | null>(null);
  const [threadText, setThreadText] = useState("");
  const [threadBusy, setThreadBusy] = useState(false);

  useImperativeHandle(ref, () => ({
    openNewPost: () => openComposer(),
  }));

  /* ── auto-focus textarea when composer opens ── */
  useEffect(() => {
    if (showComposer) {
      setTimeout(() => textareaRef.current?.focus(), 120);
    }
  }, [showComposer]);

  /* ── close post menu on outside click ── */
  useEffect(() => {
    if (!openMenuId) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-post-menu]")) setOpenMenuId(null);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [openMenuId]);

  useEffect(() => {
    if (!publishMenu) return;
    const handler = (e: MouseEvent) => {
      if (publishMenuRef.current && !publishMenuRef.current.contains(e.target as Node)) setPublishMenu(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [publishMenu]);

  /* ── lock body scroll when composer is open ── */
  useEffect(() => {
    if (showComposer) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [showComposer]);

  const bioText = ar ? (doctor.bioAr ?? doctor.bio) : (doctor.bio ?? doctor.bioAr);
  const activeCat = POST_CATEGORIES.find(c => c.id === category)!;

  function openComposer(post?: PostRow) {
    if (post) {
      setEditingId(post.id);
      setContent(post.content);
      setMedia({
        imageUrl: post.mediaType === "video" ? "" : (post.imageUrl ?? ""),
        videoUrl: post.videoUrl ?? "",
        mediaType: (post.mediaType as "image" | "video" | null) ?? null,
        previewName: post.mediaType === "video"
          ? (ar ? "فيديو مرفق" : "Attached video")
          : post.imageUrl ? (ar ? "صورة مرفقة" : "Attached image") : "",
      });
      setCategory("general");
      setTags(parsePicked(post.taggedDoctors));
    } else {
      setEditingId(null);
      setContent("");
      setMedia(emptyMedia());
      setCategory("general");
      setTags([]);
    }
    setError("");
    setShowComposer(true);
  }

  function closeComposer() {
    setShowComposer(false);
    setEditingId(null);
    setContent("");
    setMedia(emptyMedia());
    setCategory("general");
    setTags([]);
    setError("");
    if (fileRef.current) fileRef.current.value = "";
  }

  function clearMedia() {
    setMedia(emptyMedia());
    if (fileRef.current) fileRef.current.value = "";
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");

    const isVideo = file.type.startsWith("video/") || /\.(mp4|webm|mov)$/i.test(file.name);
    const isImage = file.type.startsWith("image/") || /\.(jpe?g|png|webp|gif)$/i.test(file.name);

    if (!isVideo && !isImage) {
      setError(ar ? "نوع الملف غير مدعوم" : "Unsupported file type");
      return;
    }

    if (isImage) {
      setEditorFile(file);
      return;
    }

    await uploadFile(file);
  }

  async function uploadFile(file: File) {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const data = await uploadDoctorPostMedia(formData);

      if (!data.success) {
        const errMap: Record<string, string> = {
          file_too_large: ar ? "الملف كبير جداً (صورة 5MB / فيديو 25MB)" : "File too large (image 5MB / video 25MB)",
          invalid_type: ar ? "نوع الملف غير مدعوم" : "Unsupported file type",
          unauthorized: ar ? "غير مصرّح" : "Unauthorized",
          upload_failed: ar ? "فشل رفع الملف — حاول مجدداً" : "Upload failed — try again",
          no_file: ar ? "لم يُحدَّد ملف" : "No file selected",
        };
        setError(errMap[data.error ?? ""] ?? (ar ? "فشل الرفع" : "Upload failed"));
        setUploading(false);
        return;
      }

      if (data.mediaType === "video") {
        setMedia({ imageUrl: "", videoUrl: data.url!, mediaType: "video", previewName: file.name });
      } else {
        setMedia({ imageUrl: data.url!, videoUrl: "", mediaType: "image", previewName: file.name });
      }
    } catch {
      setError(ar ? "فشل رفع الملف" : "File upload failed");
    }
    setUploading(false);
  }

  async function handleSubmit() {
    if (!content.trim()) return;
    setBusy(true);
    setError("");

    const payload = {
      content: content.trim(),
      imageUrl: media.mediaType === "image" ? media.imageUrl : undefined,
      videoUrl: media.mediaType === "video" ? media.videoUrl : undefined,
      mediaType: media.mediaType,
      taggedDoctorIds: tags.map((t) => t.id),
    };

    const r = editingId
      ? await updateDoctorPost(editingId, payload)
      : await createDoctorPost(payload);

    if (r.success) {
      closeComposer();
      router.refresh();
    } else {
      const errMap: Record<string, string> = {
        image_too_large: ar ? "الصورة كبيرة جداً" : "Image too large",
        invalid_video: ar ? "فيديو غير صالح" : "Invalid video",
        invalid_image: ar ? "صورة غير صالحة" : "Invalid image",
      };
      setError(errMap[r.error ?? ""] ?? (ar ? "فشل الحفظ" : "Save failed"));
    }
    setBusy(false);
  }

  async function handleDelete(id: string) {
    if (!confirm(ar ? "حذف هذا المنشور؟" : "Delete this post?")) return;
    setBusy(true);
    const r = await deleteDoctorPost(id);
    if (r.success) {
      setPosts((prev) => prev.filter((p) => p.id !== id));
      router.refresh();
    }
    setBusy(false);
  }

  async function toggleThread(postId: string) {
    if (threadPostId === postId) {
      setThreadPostId(null);
      setThreadReply(null);
      return;
    }
    setThreadPostId(postId);
    setThread([]);
    setThreadReply(null);
    setThreadText("");
    setThreadBusy(true);
    const r = await getPostComments(postId);
    if (r.success) {
      setThread(r.comments);
      setThreadViewerId(r.viewerId);
    } else {
      setThread([]);
    }
    setThreadBusy(false);
  }

  async function sendThreadReply(e: React.FormEvent) {
    e.preventDefault();
    if (!threadPostId || !threadText.trim()) return;
    const text = threadText.trim();
    const parentId = threadReply?.id;
    setThreadBusy(true);
    const r = await addComment(threadPostId, text, parentId);
    if (r.success) {
      const mine: FeedComment = {
        id: `temp-${Date.now()}`,
        content: text,
        createdAt: new Date(),
        patientId: threadViewerId,
        patientName: ar ? doctor.nameAr : doctor.name,
        isDoctor: true,
        replies: [],
      };
      setThread((rows) => (
        parentId
          ? rows.map((c) => (c.id === parentId ? { ...c, replies: [...c.replies, mine] } : c))
          : [...rows, mine]
      ));
      setPosts((rows) => rows.map((p) => (
        p.id === threadPostId
          ? { ...p, _count: { ...p._count, comments: p._count.comments + 1 } }
          : p
      )));
      setThreadText("");
      setThreadReply(null);
    }
    setThreadBusy(false);
  }

  function renderThreadComment(c: FeedComment, rootId: string, nested = false) {
    const name = c.isDoctor ? (ar ? doctor.nameAr : doctor.name) : c.patientName;
    return (
      <div key={c.id} style={nested ? { marginInlineStart: 22 } : undefined}>
        <div style={{ background: "var(--bg-hover)", borderRadius: 14, padding: "8px 12px" }}>
          <p className="text-xs font-bold" style={{ color: "var(--text-1)" }}>
            {name}
            {c.isDoctor && <span className="ms-1.5 text-[10px] font-semibold" style={{ color: "#7ad4ff" }}>{ar ? "الطبيب" : "Doctor"}</span>}
          </p>
          <p className="text-[13px] leading-relaxed" style={{ color: "var(--text-2)" }}>{c.content}</p>
        </div>
        <button
          type="button"
          onClick={() => setThreadReply({ id: rootId, name })}
          className="text-xs font-bold"
          style={{ color: "var(--text-3)", padding: "4px 8px" }}
        >
          {ar ? "رد" : "Reply"}
        </button>
        {c.replies.length > 0 && (
          <div className="flex flex-col gap-2">
            {c.replies.map((reply) => renderThreadComment(reply, rootId, true))}
          </div>
        )}
      </div>
    );
  }

  const charCount = content.length;
  const isOverLimit = charCount > MAX_CHARS;
  const canPublish = content.trim().length > 0 && !isOverLimit && !uploading && !busy;

  return (
    <div className="space-y-5">

      {/* ── Profile header ── */}
      <div className="rounded-2xl border border-white/8 bg-white/3 p-5 space-y-4">
        <div className="flex items-start gap-4">
          <StoryAvatarButton
            doctor={{
              id: doctor.id,
              name: doctor.name,
              nameAr: doctor.nameAr,
              logoUrl: doctor.logoUrl,
              specialtyId: doctor.specialtyId,
            }}
            locale={locale}
            size="xl"
            hasStory={hasActiveStory}
            profileBase={`/${locale}/doctor/feed?doctor=`}
          />
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-black text-white truncate">
              {ar ? doctor.nameAr : doctor.name}
            </h1>
            <p className="text-xs text-indigo-400 mt-0.5">
              {ar ? doctor.specialtyAr : doctor.specialtyEn}
            </p>
            {doctor.experienceYears != null && doctor.experienceYears > 0 && (
              <p className="flex items-center gap-1 text-[11px] text-white/45 mt-1">
                <Star size={10} className="text-amber-400" />
                {doctor.experienceYears} {ar ? "سنة خبرة" : "years experience"}
              </p>
            )}
          </div>
          <div className="shrink-0 flex items-center gap-2">
            <ShareDoctorProfileButton
              doctorId={doctor.id}
              doctorName={ar ? doctor.nameAr : doctor.name}
              locale={locale}
              variant="icon"
            />
            <Link
              href={`/${locale}/doctor/settings`}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-white/40 hover:text-white hover:bg-white/5 transition"
              title={ar ? "تعديل الملف" : "Edit profile"}
            >
              <Settings size={16} />
            </Link>
            <div ref={publishMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setPublishMenu((open) => !open)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-white/70 hover:text-white hover:bg-white/5 transition"
                title={ar ? "منشور أو قصة" : "Post or story"}
                aria-label={ar ? "منشور أو قصة" : "Post or story"}
              >
                <Plus size={16} className={publishMenu ? "rotate-45 transition-transform" : "transition-transform"} />
              </button>
              {publishMenu && (
                <div
                  className="absolute top-full z-30 mt-2 w-64"
                  style={{ insetInlineEnd: 0, display: "flex", flexDirection: "column", gap: 8 }}
                >
                  <button
                    type="button"
                    onClick={() => { setPublishMenu(false); openComposer(); }}
                    style={listRowStyle}
                  >
                    <span style={listTileStyle}><PenLine className="h-[18px] w-[18px]" /></span>
                    <span className="min-w-0 flex-1 text-start">
                      <span className="block text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>{ar ? "منشور جديد" : "New post"}</span>
                      <span className="block text-xs" style={{ color: "var(--text-3)" }}>{ar ? "نصيحة، إعلان، أو تحديث" : "A tip, announcement, or update"}</span>
                    </span>
                  </button>
                  {onNewStory && (
                    <button
                      type="button"
                      onClick={() => { setPublishMenu(false); onNewStory(); }}
                      style={listRowStyle}
                    >
                      <span style={listTileStyle}><Sparkles className="h-[18px] w-[18px]" /></span>
                      <span className="min-w-0 flex-1 text-start">
                        <span className="block text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>{ar ? "قصة جديدة" : "New story"}</span>
                        <span className="block text-xs" style={{ color: "var(--text-3)" }}>{ar ? "تختفي بعد 24 ساعة" : "Disappears after 24 hours"}</span>
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {bioText && (
          <p className="text-sm text-white/65 leading-relaxed whitespace-pre-wrap">{bioText}</p>
        )}

        <DoctorRatingBadge
          average={ratingStats.average}
          count={ratingStats.count}
          locale={locale}
          className="pt-1"
        />

        <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-white/5">
          <div>
            <p className="text-lg font-black text-white">{posts.length}</p>
            <p className="text-[10px] text-white/40">{ar ? "منشور" : "Posts"}</p>
          </div>
          <div>
            <p className="text-lg font-black text-white">{followerCount}</p>
            <p className="text-[10px] text-white/40">{ar ? "متابِع" : "Followers"}</p>
          </div>
          <div>
            <p className="text-lg font-black text-white">
              {ratingStats.count > 0 ? ratingStats.average.toFixed(1) : "—"}
            </p>
            <p className="text-[10px] text-white/40">
              {ar ? "تقييم" : "Rating"} ({ratingStats.count})
            </p>
          </div>
        </div>

        <ShareDoctorProfileButton
          doctorId={doctor.id}
          doctorName={ar ? doctor.nameAr : doctor.name}
          locale={locale}
          variant="card"
        />
      </div>

      {afterProfile}

      {/* ── Posts section header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white">
            {ar ? "المنشورات" : "Posts"}
          </h2>
          <p className="text-xs text-white/40 mt-0.5">
            {posts.length > 0
              ? `${posts.length} ${ar ? "منشور" : "posts"}`
              : (ar ? "لا منشورات بعد" : "No posts yet")}
          </p>
        </div>
      </div>

      {/* ── Posts list ── */}
      {posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center space-y-3">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5">
            <Stethoscope size={24} className="text-white/25" />
          </div>
          <p className="text-sm text-white/30">
            {ar ? "لا منشورات بعد — شارك أول نصيحة طبية" : "No posts yet — share your first medical tip"}
          </p>
          <button type="button" onClick={() => openComposer()} style={{ ...listRowStyle, maxWidth: 360, margin: "0 auto" }}>
            <span style={listTileStyle}><PenLine className="h-[18px] w-[18px]" /></span>
            <span className="min-w-0 flex-1 text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>
              {ar ? "أنشئ منشوراً الآن" : "Create a post now"}
            </span>
          </button>
        </div>
      ) : (
        <div className="-mx-9 sm:mx-0 sm:overflow-hidden sm:rounded-2xl sm:border sm:border-white/8">
          {posts.map((post) => {
            const dateStr = formatDistanceToNow(new Date(post.createdAt), {
              addSuffix: true,
              locale: ar ? arLocale : undefined,
            });
            return (
              <div key={post.id} className="group feed-card">
                {/* Post header */}
                <div className="flex items-center gap-3 px-4 pt-4 pb-3">
                  <DoctorAvatar logoUrl={doctor.logoUrl} specialtyId={doctor.specialtyId} size="sm" round hasStory={hasActiveStory} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white">{ar ? doctor.nameAr : doctor.name}</p>
                    <p className="text-[11px] text-white/35">{dateStr}</p>
                  </div>
                  {/* Actions menu */}
                  <div className="relative" data-post-menu>
                    <button
                      onClick={() => setOpenMenuId(openMenuId === post.id ? null : post.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl text-white/30 hover:text-white hover:bg-white/8 transition sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <MoreHorizontal size={16} />
                    </button>
                    {openMenuId === post.id && (
                      <div className="absolute end-0 z-20 mt-1 w-36 overflow-hidden rounded-xl border border-white/10 bg-[#141829] shadow-2xl">
                        <button
                          onClick={() => { setOpenMenuId(null); openComposer(post); }}
                          className="flex w-full items-center gap-2.5 px-3 py-2.5 text-xs text-white/70 hover:bg-white/8 transition"
                        >
                          <Pencil size={13} />
                          {ar ? "تعديل المنشور" : "Edit post"}
                        </button>
                        <button
                          onClick={() => { setOpenMenuId(null); handleDelete(post.id); }}
                          disabled={busy}
                          className="flex w-full items-center gap-2.5 px-3 py-2.5 text-xs text-rose-400 hover:bg-rose-500/10 transition"
                        >
                          <Trash2 size={13} />
                          {ar ? "حذف المنشور" : "Delete post"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Content */}
                {parsePicked(post.taggedDoctors).length > 0 && (
                  <p className="-mt-1 px-4 pb-2.5 text-[12.5px] text-white/40">
                    {ar ? "مع " : "with "}
                    {parsePicked(post.taggedDoctors).map((t) => (
                      <span key={t.id} className="me-1.5 font-semibold text-indigo-400">@{ar ? t.nameAr : t.name}</span>
                    ))}
                  </p>
                )}
                <p className="px-4 pb-3 text-[14.5px] text-white/85 whitespace-pre-wrap leading-[1.8]">
                  {post.content}
                </p>

                {/* Media */}
                {(post.imageUrl || post.videoUrl) && (
                  <PostMedia
                    imageUrl={post.imageUrl}
                    videoUrl={post.videoUrl}
                    mediaType={post.mediaType}
                    locale={locale}
                    className="block w-full max-h-[560px] object-cover"
                  />
                )}

                {/* Stats footer */}
                <div className="flex items-center gap-4 px-4 py-3">
                  <div className="flex items-center gap-1.5 text-xs text-white/35">
                    <Heart size={13} />
                    <span>{post._count.likes}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleThread(post.id)}
                    className="flex items-center gap-1.5 text-xs text-white/35 hover:text-white"
                  >
                    <MessageCircle size={13} />
                    <span>{post._count.comments}</span>
                  </button>
                  <div className="flex items-center gap-1.5 text-xs text-white/35">
                    <Bookmark size={13} />
                    <span>{post._count.savedBy}</span>
                  </div>
                  <span className="ms-auto text-[10px] text-white/20">
                    {format(new Date(post.createdAt), "d MMM yyyy", { locale: ar ? arLocale : undefined })}
                  </span>
                </div>
                {threadPostId === post.id && (
                  <div className="flex flex-col gap-2" style={{ borderTop: "1px solid var(--border)", padding: "12px 16px" }}>
                    {threadBusy && thread.length === 0 ? (
                      <p className="text-xs" style={{ color: "var(--text-3)" }}>{ar ? "جارٍ فتح التعليقات..." : "Opening comments..."}</p>
                    ) : thread.length === 0 ? (
                      <p className="text-xs" style={{ color: "var(--text-3)" }}>{ar ? "لا تعليقات بعد" : "No comments yet"}</p>
                    ) : (
                      thread.map((c) => renderThreadComment(c, c.id))
                    )}
                    <form onSubmit={sendThreadReply} className="flex flex-col gap-2">
                      {threadReply && (
                        <div className="flex items-center justify-between" style={{ padding: "6px 10px", borderRadius: 10, background: "var(--bg-hover)" }}>
                          <span className="text-xs" style={{ color: "var(--text-2)" }}>{ar ? `الرد على ${threadReply.name}` : `Replying to ${threadReply.name}`}</span>
                          <button type="button" onClick={() => setThreadReply(null)} className="text-xs font-semibold" style={{ color: "var(--text-3)", padding: "2px 6px" }}>{ar ? "إلغاء" : "Cancel"}</button>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <input
                          value={threadText}
                          onChange={(e) => setThreadText(e.target.value)}
                          placeholder={threadReply ? (ar ? `اكتب ردك على ${threadReply.name}...` : `Reply to ${threadReply.name}...`) : (ar ? "اكتب تعليقاً..." : "Write a comment...")}
                          className="flex-1 rounded-full text-sm outline-none"
                          style={{ background: "var(--bg-input)", border: "1px solid var(--border)", color: "var(--text-1)", padding: "8px 14px" }}
                        />
                        <button
                          type="submit"
                          disabled={threadBusy || !threadText.trim()}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-500 text-white disabled:opacity-35"
                        >
                          <Send size={14} className={ar ? "-scale-x-100" : ""} />
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          COMPOSER OVERLAY — full-screen on mobile, modal on desktop
      ══════════════════════════════════════════════════════════ */}
      {showComposer && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={closeComposer}
          />

          {/* Composer panel */}
          <div
            className="relative z-10 w-full sm:max-w-lg sm:mx-4 flex flex-col rounded-t-3xl sm:rounded-3xl overflow-hidden"
            style={{
              background: "linear-gradient(180deg, #131726 0%, #0e1220 100%)",
              border: "1px solid rgba(255,255,255,0.08)",
              maxHeight: "92dvh",
            }}
          >
            {/* ── Drag handle (mobile) ── */}
            <div className="sm:hidden flex justify-center pt-3 pb-1 shrink-0">
              <div className="h-1 w-10 rounded-full bg-white/15" />
            </div>

            {/* ── Header ── */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-white/8 shrink-0">
              <button
                type="button"
                onClick={closeComposer}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white/40 hover:text-white hover:bg-white/8 transition"
              >
                <X size={18} />
              </button>
              <h2 className="flex-1 text-sm font-bold text-white">
                {editingId
                  ? (ar ? "تعديل المنشور" : "Edit post")
                  : (ar ? "منشور جديد" : "New post")}
              </h2>
            </div>

            {/* ── Scrollable body ── */}
            <div className="flex-1 overflow-y-auto min-h-0">

              {/* Category chips — two opposite two */}
              <div className="grid grid-cols-2 gap-2 px-4 pt-4">
                {POST_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isActive = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id as CategoryId)}
                      style={{
                        ...listRowStyle,
                        gap: 8,
                        padding: "8px 10px",
                        ...(isActive ? { borderColor: "rgba(56,189,248,.7)", background: "rgba(2,132,199,.16)" } : {}),
                      }}
                    >
                      <span style={{ ...listTileStyle, width: 32, height: 32, borderRadius: 10 }}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1 text-[13px] font-semibold" style={{ color: "var(--text-1)" }}>
                        {ar ? cat.labelAr : cat.labelEn}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Doctor identity row */}
              <div className="flex items-center gap-3 px-4 py-3">
                <DoctorAvatar logoUrl={doctor.logoUrl} specialtyId={doctor.specialtyId} size="md" round />
                <div>
                  <p className="text-sm font-semibold text-white">{ar ? doctor.nameAr : doctor.name}</p>
                  <p className="text-[11px] text-white/40">{ar ? doctor.specialtyAr : doctor.specialtyEn}</p>
                </div>
              </div>

              {/* Textarea */}
              <div className="px-4 pb-3">
                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={6}
                  placeholder={ar ? activeCat.placeholderAr : activeCat.placeholderEn}
                  className="w-full rounded-2xl bg-white/5 border border-white/8 px-4 py-3.5 text-sm text-white placeholder:text-white/20 outline-none focus:border-indigo-500/40 focus:bg-white/7 resize-none transition leading-relaxed"
                  style={{ minHeight: "140px" }}
                />
                {/* Char counter */}
                <div className="flex items-center justify-end mt-2">
                  <span className={`text-[11px] tabular-nums ${
                    isOverLimit ? "text-rose-400" : charCount > MAX_CHARS * 0.8 ? "text-amber-400" : "text-white/25"
                  }`}>
                    {charCount} / {MAX_CHARS}
                  </span>
                </div>
              </div>

              {/* Tag doctors */}
              <div className="px-4 pb-3">
                <DoctorTagPicker locale={locale} value={tags} onChange={setTags} />
              </div>

              {/* Media preview */}
              {media.mediaType && (
                <div className="mx-4 mb-3 relative rounded-2xl overflow-hidden border border-white/10">
                  <PostMedia
                    imageUrl={media.mediaType === "image" ? media.imageUrl : null}
                    videoUrl={media.mediaType === "video" ? media.videoUrl : null}
                    mediaType={media.mediaType}
                    locale={locale}
                    className="w-full max-h-56 object-cover"
                  />
                  <button
                    type="button"
                    onClick={clearMedia}
                    className="absolute top-2 end-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 transition"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="mx-4 mb-3 flex items-center gap-2 rounded-xl bg-rose-500/10 border border-rose-500/20 px-3 py-2 text-xs text-rose-400">
                  <AlertCircle size={13} />
                  {error}
                </div>
              )}

              {/* Bottom spacing */}
              <div className="h-4" />
            </div>

            {/* ── Footer toolbar ── */}
            <div className="flex flex-col gap-2 px-4 py-3 border-t border-white/8 shrink-0 bg-black/20">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => {
                    if (fileRef.current) {
                      fileRef.current.accept = "image/jpeg,image/png,image/webp,image/gif";
                      fileRef.current.click();
                    }
                  }}
                  style={{ ...mediaPickBtn, opacity: uploading ? 0.5 : 1 }}
                >
                  {uploading ? <Loader2 size={15} className="animate-spin" /> : <ImageIcon size={15} />}
                  {ar ? "إضافة صورة" : "Add a photo"}
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => {
                    if (fileRef.current) {
                      fileRef.current.accept = "video/mp4,video/webm,video/quicktime";
                      fileRef.current.click();
                    }
                  }}
                  style={{ ...mediaPickBtn, opacity: uploading ? 0.5 : 1 }}
                >
                  <Video size={15} />
                  {ar ? "إضافة فيديو" : "Add a video"}
                </button>
              </div>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!canPublish}
                style={{
                  ...listRowStyle,
                  background: canPublish ? "linear-gradient(180deg, #38bdf8, #0284c7)" : "var(--bg-surface)",
                  color: canPublish ? "#fff" : "var(--text-3)",
                  border: "none",
                  opacity: canPublish ? 1 : 0.55,
                }}
              >
                <span style={{ ...listTileStyle, background: "rgba(255,255,255,0.18)", color: "inherit", border: "none" }}>
                  {busy ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <CheckCircle2 className="h-[18px] w-[18px]" />}
                </span>
                <span className="min-w-0 flex-1 text-[15px] font-semibold">{ar ? "نشر المنشور" : "Publish post"}</span>
              </button>

              {/* Hidden file input */}
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          </div>
        </div>
      )}

      {/* Media editor */}
      {editorFile && (
        <MediaEditor
          file={editorFile}
          locale={locale}
          onCancel={() => {
            setEditorFile(null);
            if (fileRef.current) fileRef.current.value = "";
          }}
          onSkip={(original) => {
            setEditorFile(null);
            uploadFile(original);
          }}
          onApply={(edited) => {
            setEditorFile(null);
            uploadFile(edited);
          }}
        />
      )}
    </div>
  );
});

export default DoctorPostsClient;
