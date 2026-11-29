"use client";

import { useState } from "react";
import DoctorAvatar from "@/components/ui/DoctorAvatar";
import StoryViewer from "@/app/[locale]/patient/components/StoryViewer";
import type { StoryFeedDoctor } from "@/app/actions/doctorStories";

export default function StoryAvatarButton({
  doctor,
  locale,
  size = "lg",
  hasStory,
  profileBase,
}: {
  doctor: Omit<StoryFeedDoctor, "hasActiveStory">;
  locale: string;
  size?: "sm" | "md" | "lg" | "xl";
  hasStory: boolean;
  profileBase?: string;
}) {
  const ar = locale === "ar";
  const [open, setOpen] = useState(false);

  if (!hasStory) {
    return <DoctorAvatar logoUrl={doctor.logoUrl} specialtyId={doctor.specialtyId} size={size} round />;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={ar ? "عرض القصة" : "View story"}
        className="shrink-0 transition active:scale-95"
      >
        <DoctorAvatar logoUrl={doctor.logoUrl} specialtyId={doctor.specialtyId} size={size} round hasStory />
      </button>
      {open && (
        <StoryViewer
          doctor={{ ...doctor, hasActiveStory: true }}
          locale={locale}
          profileBase={profileBase}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
