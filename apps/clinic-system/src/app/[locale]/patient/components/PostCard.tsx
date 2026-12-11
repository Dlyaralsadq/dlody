"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { ar as arLocale, enUS } from "date-fns/locale";
import {
  Heart,
  MessageCircle,
  Bookmark,
  UserPlus,
  UserCheck,
  Pencil,
  Trash2,
  Send,
  MoreHorizontal,
  Share2,
  BadgeCheck,
} from "lucide-react";
import type { FeedPost } from "@/app/actions/patientSocial";
import {
  toggleLikePost,
  toggleSavePost,
  toggleFollowDoctor,
  addComment,
  updateComment,
  deleteComment,
} from "@/app/actions/patientSocial";
import DoctorAvatar from "@/components/ui/DoctorAvatar";
import { listRowStyle, listTileStyle } from "@/components/layout/AppNavRow";
import PostMedia from "@/components/ui/PostMedia";
import StoryViewer from "./StoryViewer";

interface PostCardProps {
  post: FeedPost;
  locale: string;
  patientId: string;
  showFollowButton?: boolean;
  isFollowingDoctor?: boolean;
  /** "doctor" keeps likes and saves off. Comments stay open for any signed-in account. */
  viewer?: "patient" | "doctor";
  /** Doctor record id of the signed-in viewer, so their own replies show as the doctor. */
  ownDoctorId?: string;
  /** Display name for a reply written by someone other than the post's doctor. */
  viewerName?: string;
  /** Prefix for doctor profile links; the doctor id is appended. */
  profileBase?: string;
}

const CLAMP_CHARS = 220;

export default function PostCard({
  post: initial,
  locale,
  patientId,
  showFollowButton,
  isFollowingDoctor: initialFollowing,
  viewer = "patient",
  ownDoctorId,
  viewerName,
  profileBase,
}: PostCardProps) {
  const ar = locale === "ar";
  const readOnly = viewer === "doctor";
  const canWrite = Boolean(patientId);
  const base = profileBase ?? `/${locale}/patient/doctor/`;
  if (readOnly) showFollowButton = false;
  const router = useRouter();
  const [post, setPost] = useState(initial);
  const [following, setFollowing] = useState(
    initialFollowing ?? initial.isFollowingDoctor ?? false
  );
  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null);
  const [showComments, setShowComments] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [burst, setBurst] = useState(false);
  const [likePop, setLikePop] = useState(false);
  const [shared, setShared] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const burstTimer = useRef<number | null>(null);

  const doctorName = ar ? post.doctor.nameAr : post.doctor.name;
  const specialty = ar ? post.doctor.specialty.nameAr : post.doctor.specialty.name;
  const profileHref = `${base}${post.doctor.id}`;
  const timeAgo = formatDistanceToNow(new Date(post.createdAt), {
    addSuffix: true,
    locale: ar ? arLocale : enUS,
  });
  const isLong = (post.content?.length ?? 0) > CLAMP_CHARS;
  const hasMedia = !!(post.imageUrl || post.videoUrl);
  const isImage = hasMedia && post.mediaType !== "video" && !post.videoUrl;

  async function handleLike() {
    setBusy("like");
    setLikePop(true);
    window.setTimeout(() => setLikePop(false), 350);
    const r = await toggleLikePost(post.id);
    if (r.success) {
      setPost((p) => ({ ...p, isLiked: r.liked, likeCount: r.likeCount }));
    }
    setBusy(null);
  }

  function handleDoubleTap() {
    if (burstTimer.current) window.clearTimeout(burstTimer.current);
    setBurst(true);
    burstTimer.current = window.setTimeout(() => setBurst(false), 800);
    if (!post.isLiked && busy !== "like") handleLike();
  }

  async function handleShare() {
    const url = `${window.location.origin}/${locale}/d/${post.doctor.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: doctorName, text: post.content?.slice(0, 120), url });
      } else {
        await navigator.clipboard.writeText(url);
        setShared(true);
        window.setTimeout(() => setShared(false), 1800);
      }
    } catch { /* dismissed */ }
  }

  async function handleSave() {
    setBusy("save");
    const r = await toggleSavePost(post.id);
    if (r.success) setPost((p) => ({ ...p, isSaved: r.saved }));
    setBusy(null);
  }

  async function handleFollow() {
    setBusy("follow");
    const r = await toggleFollowDoctor(post.doctor.id);
    if (r.success) setFollowing(r.following);
    setBusy(null);
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setBusy("comment");
    const text = commentText.trim();
    const parentId = replyTo?.id;
    const r = await addComment(post.id, text, parentId);
    if (r.success) {
      const asPostDoctor = !!ownDoctorId && post.doctor.id === ownDoctorId;
      const mine = {
        id: `temp-${Date.now()}`,
        content: text,
        createdAt: new Date(),
        patientId,
        patientName: asPostDoctor
          ? (ar ? post.doctor.nameAr : post.doctor.name)
          : (viewerName || (ar ? "أنت" : "You")),
        isDoctor: asPostDoctor,
        replies: [],
      };
      setPost((p) => ({
        ...p,
        commentCount: p.commentCount + 1,
        comments: parentId
          ? p.comments.map((c) => (c.id === parentId ? { ...c, replies: [...c.replies, mine] } : c))
          : [...p.comments, mine],
      }));
      setCommentText("");
      setReplyTo(null);
      router.refresh();
    }
    setBusy(null);
  }

  async function handleUpdateComment(commentId: string) {
    const text = editText.trim();
    if (!text) return;
    setBusy(`edit-${commentId}`);
    const r = await updateComment(commentId, text);
    if (r.success) {
      setPost((p) => ({
        ...p,
        comments: p.comments.map((c) =>
          c.id === commentId
            ? { ...c, content: text }
            : { ...c, replies: c.replies.map((reply) => (reply.id === commentId ? { ...reply, content: text } : reply)) }
        ),
      }));
      setEditingId(null);
      router.refresh();
    }
    setBusy(null);
  }

  async function handleDeleteComment(commentId: string) {
    setOpenMenuId(null);
    if (!confirm(ar ? "حذف هذا التعليق؟" : "Delete this comment?")) return;
    setBusy(`del-${commentId}`);
    const r = await deleteComment(commentId);
    if (r.success) {
      setPost((p) => {
        const root = p.comments.find((c) => c.id === commentId);
        const removed = root ? 1 + root.replies.length : 1;
        return {
          ...p,
          commentCount: Math.max(0, p.commentCount - removed),
          comments: p.comments
            .filter((c) => c.id !== commentId)
            .map((c) => ({ ...c, replies: c.replies.filter((reply) => reply.id !== commentId) })),
        };
      });
      router.refresh();
    }
    setBusy(null);
  }

  function renderComment(c: (typeof post.comments)[number], rootId: string, nested = false) {
    const isOwn = c.patientId === patientId;
    const name = c.isDoctor ? (ar ? post.doctor.nameAr : post.doctor.name) : c.patientName;
    return (
      <div key={c.id} style={nested ? { marginInlineStart: 28 } : undefined}>
        <div className="relative flex gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-slate-600 to-slate-700 text-[11px] font-bold text-white">
            {name?.[0] ?? "؟"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="rounded-2xl" style={{ background: "var(--bg-hover)", padding: "8px 12px" }}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-bold" style={{ color: "var(--text-1)" }}>
                  {name}
                  {c.isDoctor && (
                    <span className="ms-1.5 text-[10px] font-semibold" style={{ color: "#7ad4ff" }}>{ar ? "الطبيب" : "Doctor"}</span>
                  )}
                </span>
                {isOwn && editingId !== c.id && (
                  <button
                    type="button"
                    onClick={() => setOpenMenuId((id) => (id === c.id ? null : c.id))}
                    className="shrink-0 flex h-6 w-6 items-center justify-center rounded-full transition hover:bg-white/10"
                    style={{ color: "var(--text-3)" }}
                    aria-label={ar ? "خيارات" : "Options"}
                  >
                    <MoreHorizontal size={14} />
                  </button>
                )}
              </div>
              {editingId === c.id ? (
                <div className="flex gap-2 mt-1">
                  <input
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="form-input flex-1 text-xs"
                  />
                  <button
                    onClick={() => handleUpdateComment(c.id)}
                    disabled={busy === `edit-${c.id}`}
                    className="text-xs font-semibold text-indigo-400"
                    style={{ padding: "4px 8px" }}
                  >
                    {ar ? "حفظ" : "Save"}
                  </button>
                </div>
              ) : (
                <p className="text-[13px] leading-relaxed" style={{ color: "var(--text-2)" }}>{c.content}</p>
              )}
            </div>
            {canWrite && editingId !== c.id && (
              <button
                type="button"
                onClick={() => setReplyTo({ id: rootId, name })}
                className="text-xs font-bold"
                style={{ color: replyTo?.id === rootId && replyTo.name === name ? "#7ad4ff" : "var(--text-3)", padding: "4px 8px" }}
              >
                {ar ? "رد" : "Reply"}
              </button>
            )}
          </div>

          {openMenuId === c.id && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} />
              <div
                className="absolute end-2 top-8 z-20 w-32 overflow-hidden rounded-xl shadow-xl"
                style={{ border: "1px solid var(--border)", background: "var(--bg-card-raised)" }}
              >
                <button
                  type="button"
                  onClick={() => { setEditingId(c.id); setEditText(c.content); setOpenMenuId(null); }}
                  className="flex w-full items-center gap-2 text-xs transition hover:bg-white/5"
                  style={{ color: "var(--text-2)", padding: "8px 12px" }}
                >
                  <Pencil size={12} />
                  {ar ? "تعديل" : "Edit"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteComment(c.id)}
                  disabled={busy === `del-${c.id}`}
                  className="flex w-full items-center gap-2 text-xs text-rose-400 hover:bg-rose-500/10 transition"
                  style={{ padding: "8px 12px" }}
                >
                  <Trash2 size={12} />
                  {ar ? "حذف" : "Delete"}
                </button>
              </div>
            </>
          )}
        </div>
        {c.replies.length > 0 && (
          <div className="mt-2 flex flex-col gap-2">
            {c.replies.map((reply) => renderComment(reply, rootId, true))}
          </div>
        )}
      </div>
    );
  }

  return (
    <article className="feed-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-3">
        {post.doctor.hasActiveStory ? (
          <button
            type="button"
            onClick={() => setStoryOpen(true)}
            aria-label={ar ? "عرض القصة" : "View story"}
            className="shrink-0 transition active:scale-95"
          >
            <DoctorAvatar
              logoUrl={post.doctor.logoUrl}
              specialtyId={post.doctor.specialtyId}
              size="md"
              round
              hasStory
            />
          </button>
        ) : (
          <Link href={profileHref} className="shrink-0 transition active:scale-95">
            <DoctorAvatar
              logoUrl={post.doctor.logoUrl}
              specialtyId={post.doctor.specialtyId}
              size="md"
              round
            />
          </Link>
        )}
        <div className="flex-1 min-w-0">
          <Link
            href={profileHref}
            className="flex items-center gap-1 text-[15px] font-bold leading-tight hover:opacity-80 transition"
            style={{ color: "var(--text-1)" }}
          >
            <span className="truncate">{doctorName}</span>
            <BadgeCheck size={15} className="shrink-0 text-sky-400" />
          </Link>
          <p className="text-[12px] mt-0.5 truncate" style={{ color: "var(--text-3)" }}>
            {specialty}
            <span className="mx-1.5 opacity-50">•</span>
            {timeAgo}
          </p>
        </div>
      </div>
      {showFollowButton !== false && !following && (
        <div className="px-4 pb-3">
          <button
            type="button"
            onClick={handleFollow}
            disabled={busy === "follow"}
            style={{ ...listRowStyle, opacity: busy === "follow" ? 0.6 : 1 }}
          >
            <span style={listTileStyle}><UserPlus className="h-[18px] w-[18px]" /></span>
            <span className="min-w-0 flex-1 text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>
              {ar ? "متابعة" : "Follow"}
            </span>
          </button>
        </div>
      )}
      {following && showFollowButton !== false && (
        <div className="px-4 pb-3">
          <div style={listRowStyle}>
            <span style={listTileStyle}><UserCheck className="h-[18px] w-[18px]" /></span>
            <span className="min-w-0 flex-1 text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>
              {ar ? "متابَع" : "Following"}
            </span>
          </div>
        </div>
      )}

      {post.tags.length > 0 && (
        <div className="-mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 px-4 pb-2.5 text-[12.5px]" style={{ color: "var(--text-3)" }}>
          <span>{ar ? "مع" : "with"}</span>
          {post.tags.map((t) => (
            <Link key={t.id} href={`${base}${t.id}`}
              className="font-semibold text-indigo-400 hover:text-indigo-300 transition">
              @{ar ? t.nameAr : t.name}
            </Link>
          ))}
        </div>
      )}

      {post.content && (
        <div className="px-4 pb-3">
          <p
            className={`text-[14.5px] leading-[1.8] whitespace-pre-wrap ${isLong && !expanded ? "line-clamp-4" : ""}`}
            style={{ color: "var(--text-1)" }}
          >
            {post.content}
          </p>
          {isLong && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="mt-1 text-[13px] font-semibold"
              style={{ color: "var(--text-3)" }}
            >
              {expanded ? (ar ? "عرض أقل" : "Show less") : (ar ? "عرض المزيد" : "See more")}
            </button>
          )}
        </div>
      )}

      {/* Media */}
      {hasMedia && (
        <div
          className="relative overflow-hidden bg-black/30 select-none"
          onDoubleClick={isImage && !readOnly ? handleDoubleTap : undefined}
        >
          <PostMedia
            imageUrl={post.imageUrl}
            videoUrl={post.videoUrl}
            mediaType={post.mediaType}
            locale={locale}
            className="block w-full max-h-[560px] object-cover"
          />
          {burst && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <Heart size={96} className="heart-burst fill-white text-white drop-shadow-[0_6px_24px_rgba(0,0,0,.45)]" strokeWidth={0} />
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between px-2 pt-2">
        <div className="flex items-center">
          <button
            onClick={readOnly ? undefined : handleLike}
            disabled={busy === "like" || readOnly}
            aria-label={ar ? "إعجاب" : "Like"}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-white/5 ${
              post.isLiked ? "text-rose-500" : ""
            }`}
            style={post.isLiked ? undefined : { color: "var(--text-2)" }}
          >
            <Heart
              size={23}
              className={`${post.isLiked ? "fill-current" : ""} ${likePop ? "like-pop" : ""}`}
              strokeWidth={post.isLiked ? 0 : 1.8}
            />
          </button>
          <button
            onClick={() => setShowComments((v) => !v)}
            aria-label={ar ? "تعليق" : "Comment"}
            className="flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-white/5"
            style={{ color: "var(--text-2)" }}
          >
            <MessageCircle size={22} strokeWidth={1.8} className={ar ? "" : "-scale-x-100"} />
          </button>
          <button
            onClick={handleShare}
            aria-label={ar ? "مشاركة" : "Share"}
            className="flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-white/5"
            style={{ color: shared ? "rgb(52,211,153)" : "var(--text-2)" }}
          >
            <Share2 size={20} strokeWidth={1.8} />
          </button>
        </div>
        {!readOnly && <button
          onClick={handleSave}
          disabled={busy === "save"}
          aria-label={ar ? "حفظ" : "Save"}
          className={`flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-white/5 ${
            post.isSaved ? "text-amber-400" : ""
          }`}
          style={post.isSaved ? undefined : { color: "var(--text-2)" }}
        >
          <Bookmark size={21} className={post.isSaved ? "fill-current" : ""} strokeWidth={post.isSaved ? 0 : 1.8} />
        </button>}
      </div>

      {/* Engagement summary */}
      <div className="px-4 pb-4 pt-0.5 space-y-1">
        {post.likeCount > 0 && (
          <p className="text-[13px] font-semibold" style={{ color: "var(--text-1)" }}>
            {ar ? `${post.likeCount.toLocaleString("ar")} إعجاب` : `${post.likeCount.toLocaleString()} ${post.likeCount === 1 ? "like" : "likes"}`}
          </p>
        )}
        {shared && (
          <p className="text-[12px] text-emerald-400">{ar ? "تم نسخ الرابط" : "Link copied"}</p>
        )}
        {post.commentCount > 0 && !showComments && (
          <button
            type="button"
            onClick={() => setShowComments(true)}
            className="text-[13px]"
            style={{ color: "var(--text-3)" }}
          >
            {ar ? `عرض التعليقات (${post.commentCount})` : `View all ${post.commentCount} comments`}
          </button>
        )}
      </div>

      {/* Comments */}
      {showComments && (
        <div className="px-4 pb-4 pt-3 space-y-2.5" style={{ borderTop: "1px solid var(--border)" }}>
          {post.comments.length === 0 ? (
            <p className="text-xs text-center py-2" style={{ color: "var(--text-3)" }}>
              {ar ? "لا تعليقات بعد — كن أول من يعلّق" : "No comments yet — be the first"}
            </p>
          ) : (
            post.comments.map((c) => renderComment(c, c.id))
          )}

          {canWrite ? (
            <form onSubmit={handleAddComment} className="flex flex-col gap-2 pt-1">
              {replyTo && (
                <div className="flex items-center justify-between gap-2" style={{ padding: "6px 10px", borderRadius: 10, background: "var(--bg-hover)" }}>
                  <span className="text-xs" style={{ color: "var(--text-2)" }}>
                    {ar ? `الرد على ${replyTo.name}` : `Replying to ${replyTo.name}`}
                  </span>
                  <button type="button" onClick={() => setReplyTo(null)} className="text-xs font-semibold" style={{ color: "var(--text-3)", padding: "2px 6px" }}>
                    {ar ? "إلغاء" : "Cancel"}
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={replyTo ? (ar ? `اكتب ردك على ${replyTo.name}...` : `Reply to ${replyTo.name}...`) : (ar ? "أضف تعليقاً..." : "Add a comment...")}
                  className="flex-1 rounded-full text-sm outline-none transition focus:ring-1 focus:ring-indigo-500/40"
                  style={{ background: "var(--bg-input)", border: "1px solid var(--border)", color: "var(--text-1)", padding: "8px 14px" }}
                />
                <button
                  type="submit"
                  disabled={busy === "comment" || !commentText.trim()}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white transition hover:opacity-90 active:scale-95 disabled:opacity-35 shrink-0"
                >
                  <Send size={15} className={ar ? "-scale-x-100" : ""} />
                </button>
              </div>
            </form>
          ) : (
            <Link
              href={`/${locale}/patient/login`}
              className="text-xs font-bold"
              style={{ color: "#7ad4ff", padding: "8px 4px" }}
            >
              {ar ? "سجّل الدخول للرد على التعليقات" : "Sign in to reply"}
            </Link>
          )}
        </div>
      )}
      {storyOpen && (
        <StoryViewer
          doctor={{
            id: post.doctor.id,
            name: post.doctor.name,
            nameAr: post.doctor.nameAr,
            logoUrl: post.doctor.logoUrl,
            specialtyId: post.doctor.specialtyId,
            hasActiveStory: true,
          }}
          locale={locale}
          profileBase={base}
          onClose={() => setStoryOpen(false)}
        />
      )}
    </article>
  );
}
