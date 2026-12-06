"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCheck, Loader2, MessageCircle, Send, X } from "lucide-react";
import {
  getClinicChatState,
  markClinicChatRead,
  sendClinicChat,
  type ClinicChatMessage,
} from "@/app/actions/clinicChat";

export default function ClinicDeskChat({ locale }: { locale: string }) {
  const ar = locale === "ar";
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [denied, setDenied] = useState(false);
  const [role, setRole] = useState<"doctor" | "secretary">("doctor");
  const [userId, setUserId] = useState("");
  const [hasSecretary, setHasSecretary] = useState(true);
  const [msgs, setMsgs] = useState<ClinicChatMessage[]>([]);
  const [unread, setUnread] = useState(0);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  async function load(markRead: boolean) {
    const state = await getClinicChatState();
    if (!state.ok) {
      setReady(false);
      setDenied(true);
      return;
    }
    setDenied(false);
    setReady(true);
    setRole(state.role);
    setUserId(state.userId);
    setHasSecretary(state.hasSecretary);
    setMsgs(state.messages);
    setUnread(markRead ? 0 : state.unread);
    if (markRead && state.unread > 0) await markClinicChatRead();
  }

  useEffect(() => {
    let stop = false;
    const tick = () => {
      if (!stop) void load(open);
    };
    tick();
    const timer = setInterval(tick, open ? 8000 : 20000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [open]);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [open, msgs]);

  const title = !ready
    ? (ar ? "مراسلة العيادة" : "Clinic messages")
    : role === "secretary"
      ? (ar ? "مراسلة الطبيب" : "Message the doctor")
      : (ar ? "مراسلة السكرتير" : "Message the secretary");

  async function handleSend() {
    const trimmed = text.trim();
    if (!trimmed || sending || !ready) return;
    setSending(true);
    setText("");
    const result = await sendClinicChat(trimmed);
    if (!result.success) setText(trimmed);
    await load(true);
    setSending(false);
    areaRef.current?.focus();
  }

  const grouped: { day: string; messages: ClinicChatMessage[] }[] = [];
  for (const message of msgs) {
    const day = new Date(message.createdAt).toDateString();
    const last = grouped[grouped.length - 1];
    if (last && last.day === day) last.messages.push(message);
    else grouped.push({ day, messages: [message] });
  }

  function formatTime(value: Date | string) {
    return new Date(value).toLocaleTimeString(ar ? "ar-IQ" : "en-US", { hour: "2-digit", minute: "2-digit" });
  }

  function formatDay(value: Date | string) {
    const date = new Date(value);
    if (date.toDateString() === new Date().toDateString()) return ar ? "اليوم" : "Today";
    return date.toLocaleDateString(ar ? "ar-IQ" : "en-US", { weekday: "short", month: "short", day: "numeric" });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-6 z-40 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-2xl transition-all hover:scale-105 active:scale-95"
        style={{
          [ar ? "right" : "left"]: "1.5rem",
          background: "linear-gradient(135deg,#0891b2,#2563eb)",
          boxShadow: "0 8px 32px rgba(8,145,178,.45)",
        }}
      >
        <MessageCircle className="h-4 w-4" />
        <span>{title}</span>
        {unread > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-xs font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-50" onClick={() => setOpen(false)} />
          <div
            className="fixed bottom-24 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl animate-fade-up"
            style={{
              [ar ? "right" : "left"]: "1.5rem",
              height: "min(520px, 70vh)",
              border: "1px solid rgba(8,145,178,.35)",
              background: "linear-gradient(180deg,#0f1629 0%,#0a0f24 100%)",
              boxShadow: "0 24px 64px rgba(0,0,0,.6)",
            }}
          >
            <div className="flex shrink-0 items-center justify-between px-4 py-3.5" style={{ background: "linear-gradient(135deg,rgba(8,145,178,.28),rgba(37,99,235,.16))", borderBottom: "1px solid rgba(8,145,178,.25)" }}>
              <div>
                <p className="text-sm font-bold text-white">{title}</p>
                <p className="text-xs text-cyan-200/80">{ar ? "رسائل العيادة بين الطبيب والسكرتير" : "Clinic messages between the doctor and secretary"}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="p-1 text-white/40 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3">
              {denied ? (
                <div className="flex h-full items-center justify-center px-6 text-center text-sm text-white/45">
                  {ar ? "هذه المحادثة لحساب الطبيب أو السكرتير." : "This chat is for the doctor or secretary account."}
                </div>
              ) : !ready ? (
                <div className="flex h-full items-center justify-center gap-2 text-white/30">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="text-sm">{ar ? "جاري التحميل..." : "Loading..."}</span>
                </div>
              ) : msgs.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl" style={{ background: "rgba(8,145,178,.12)", border: "1px solid rgba(8,145,178,.25)" }}>
                    <MessageCircle className="h-6 w-6 text-cyan-300" />
                  </div>
                  <p className="text-sm font-semibold text-white/70">
                    {role === "secretary"
                      ? (ar ? "اكتب للطبيب من هنا" : "Write to the doctor here")
                      : (ar ? "اكتب للسكرتير من هنا" : "Write to the secretary here")}
                  </p>
                  {role === "doctor" && !hasSecretary && (
                    <p className="text-xs text-white/35">{ar ? "لم يُضف سكرتير بعد. تصل الرسالة عند إضافته." : "No secretary yet. The message will be here when one is added."}</p>
                  )}
                </div>
              ) : grouped.map(({ day, messages }) => (
                <div key={day} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="h-px flex-1" style={{ background: "rgba(8,145,178,.2)" }} />
                    <span className="px-2 text-xs text-white/25">{formatDay(messages[0].createdAt)}</span>
                    <div className="h-px flex-1" style={{ background: "rgba(8,145,178,.2)" }} />
                  </div>
                  {messages.map((message) => {
                    const mine = message.fromUserId === userId;
                    return (
                      <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div
                          className="max-w-[80%] space-y-1 rounded-2xl px-3.5 py-2.5"
                          style={mine ? {
                            background: "linear-gradient(135deg,#0891b2,#2563eb)",
                          } : {
                            background: "rgba(255,255,255,.07)",
                            border: "1px solid rgba(255,255,255,.08)",
                          }}
                        >
                          {!mine && (
                            <p className="text-xs font-semibold text-cyan-300">
                              {message.fromName} · {message.fromRole === "doctor" ? (ar ? "طبيب" : "Doctor") : (ar ? "سكرتير" : "Secretary")}
                            </p>
                          )}
                          <p className="whitespace-pre-wrap text-sm leading-relaxed text-white">{message.content}</p>
                          <div className={`flex items-center gap-1 ${mine ? "justify-end" : "justify-start"}`}>
                            <span className="text-xs text-white/45">{formatTime(message.createdAt)}</span>
                            {mine && <CheckCheck className="h-3 w-3 text-white/50" />}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            <div className="shrink-0 px-3 py-3" style={{ borderTop: "1px solid rgba(8,145,178,.18)", background: "rgba(0,0,0,.2)" }}>
              <div className="flex items-end gap-2 rounded-xl p-2" style={{ background: "rgba(8,145,178,.08)", border: "1px solid rgba(8,145,178,.22)" }}>
                <textarea
                  ref={areaRef}
                  value={text}
                  dir="auto"
                  rows={1}
                  disabled={!ready || sending}
                  onChange={(event) => setText(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void handleSend();
                    }
                  }}
                  placeholder={ar ? "اكتب رسالتك..." : "Write a message..."}
                  className="max-h-20 flex-1 resize-none bg-transparent text-sm leading-relaxed text-white outline-none placeholder:text-white/25"
                />
                <button
                  type="button"
                  onClick={() => void handleSend()}
                  disabled={!ready || sending || !text.trim()}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg disabled:opacity-40"
                  style={{ background: "linear-gradient(135deg,#0891b2,#2563eb)" }}
                >
                  {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin text-white" /> : <Send className="h-3.5 w-3.5 text-white" />}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
