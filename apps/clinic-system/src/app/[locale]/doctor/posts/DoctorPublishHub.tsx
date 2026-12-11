"use client";

import { useRef } from "react";
import DoctorPostsClient, { type DoctorPostsClientHandle } from "./DoctorPostsClient";
import DoctorStoryManager, { type DoctorStoryManagerHandle } from "@/components/doctor/DoctorStoryManager";
import type { DoctorRatingStats } from "@/app/actions/doctorRatings";
import type { DoctorStoryItem } from "@/app/actions/doctorStories";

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

export default function DoctorPublishHub({
  locale,
  posts,
  doctor,
  followerCount,
  ratingStats,
  stories,
}: {
  locale: string;
  posts: PostRow[];
  doctor: DoctorProfile;
  followerCount: number;
  ratingStats: DoctorRatingStats;
  stories: DoctorStoryItem[];
}) {
  const ar = locale === "ar";
  const postsRef = useRef<DoctorPostsClientHandle>(null);
  const storyRef = useRef<DoctorStoryManagerHandle>(null);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-black text-white">{ar ? "المحتوى" : "Content"}</h1>
        <p className="text-xs text-white/40 mt-0.5">
          {ar ? "ملفك، ثم منشوراتك وقصصك" : "Your profile, then your posts and stories"}
        </p>
      </div>

      <DoctorPostsClient
        ref={postsRef}
        locale={locale}
        posts={posts}
        doctor={doctor}
        followerCount={followerCount}
        ratingStats={ratingStats}
        hasActiveStory={stories.length > 0}
        onNewStory={() => storyRef.current?.openNewStory()}
        afterProfile={<DoctorStoryManager ref={storyRef} locale={locale} initialStories={stories} hideTrigger />}
      />
    </div>
  );
}
