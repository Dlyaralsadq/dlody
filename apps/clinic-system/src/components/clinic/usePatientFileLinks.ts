"use client";

import { useEffect, useState } from "react";
import { issuePatientFileLinks } from "@/app/actions/patientFileLink";

type PatientFileLink = { view: string; download: string };

const REFRESH_MS = 4 * 60 * 1000;

const CHUNK = 40;

async function loadLinks(ids: string[]): Promise<Record<string, PatientFileLink>> {
  const merged: Record<string, PatientFileLink> = {};
  for (let index = 0; index < ids.length; index += CHUNK) {
    const batch = await issuePatientFileLinks(ids.slice(index, index + CHUNK));
    Object.assign(merged, batch);
  }
  return merged;
}

/** Keeps thumbnail and download addresses fresh before the five-minute window ends. */
export function usePatientFileLinks(ids: string[]): Record<string, PatientFileLink> {
  const key = [...new Set(ids.filter(Boolean))].sort().join("\n");
  const [links, setLinks] = useState<Record<string, PatientFileLink>>({});

  useEffect(() => {
    if (!key) {
      setLinks({});
      return;
    }
    const idList = key.split("\n");
    let stop = false;
    const load = () => {
      void loadLinks(idList)
        .then((next) => {
          if (!stop) setLinks(next);
        })
        .catch(() => {
          /* keep the previous addresses until they expire */
        });
    };
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [key]);

  return links;
}
