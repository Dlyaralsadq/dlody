import { isSurgeryFollowUp } from "@/lib/surgery";

export default function SurgeryBadge({
  type,
  reason,
  ar,
}: {
  type?: string | null;
  reason?: string | null;
  ar: boolean;
}) {
  if (type === "surgery") {
    return (
      <span className="inline-flex shrink-0 items-center rounded-full border border-amber-300/50 bg-amber-400/15 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
        {reason?.trim() ? (ar ? `عملية · ${reason}` : `Surgery · ${reason}`) : (ar ? "عملية" : "Surgery")}
      </span>
    );
  }
  if (isSurgeryFollowUp(reason)) {
    return (
      <span className="inline-flex shrink-0 items-center rounded-full border border-amber-200/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-100/90">
        {ar ? "متابعة بعد العملية" : "After surgery"}
      </span>
    );
  }
  return null;
}
