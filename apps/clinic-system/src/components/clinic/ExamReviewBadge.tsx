export default function ExamReviewBadge({
  holdReason,
  arrivalStatus,
  ar,
}: {
  holdReason?: string | null;
  arrivalStatus?: string;
  ar: boolean;
}) {
  if (!holdReason || arrivalStatus === "on_hold") return null;
  return (
    <span className="inline-flex shrink-0 items-center rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 text-[11px] font-semibold text-cyan-200">
      {ar ? `رؤية الفحص · ${holdReason}` : `Exam result · ${holdReason}`}
    </span>
  );
}
