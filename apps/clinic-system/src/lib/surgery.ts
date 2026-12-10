export const SURGERY_FOLLOW_UP_PREFIX = "متابعة بعد العملية";

export function isSurgeryFollowUp(reason?: string | null) {
  return Boolean(reason?.startsWith(SURGERY_FOLLOW_UP_PREFIX));
}
