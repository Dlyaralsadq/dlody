"use client";

import { useEffect } from "react";
import { isStandalonePwa } from "@/lib/platform";

const DEVICE_KEY = "tabibee_did";
const INSTALL_KEY = "tabibee_install_counted";
const DEVICE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function baghdadDay() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Baghdad",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function deviceId() {
  try {
    const existing = localStorage.getItem(DEVICE_KEY);
    if (existing && DEVICE_ID.test(existing)) return existing;
    const next = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, next);
    return next;
  } catch {
    return null;
  }
}

function rememberDevice(id: string | undefined) {
  if (!id || !DEVICE_ID.test(id)) return;
  try {
    localStorage.setItem(DEVICE_KEY, id);
  } catch {
    // Private mode can block storage. The cookie still identifies the device.
  }
}

function alreadySent(key: string) {
  try {
    if (sessionStorage.getItem(key) === "1") return true;
    sessionStorage.setItem(key, "1");
    return false;
  } catch {
    return false;
  }
}

function installAlreadyCounted() {
  try {
    return localStorage.getItem(INSTALL_KEY) === "1";
  } catch {
    return false;
  }
}

function markInstallCounted() {
  try {
    localStorage.setItem(INSTALL_KEY, "1");
  } catch {
    // The server still keeps one install row per device.
  }
}

async function post(url: string, extra?: Record<string, string>) {
  const id = deviceId();
  const response = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ deviceId: id, ...extra }),
  });
  const data = (await response.json()) as { deviceId?: string };
  rememberDevice(data.deviceId);
}

function reportVisit() {
  void post("/api/site-visit").catch(() => {});
}

function reportInstall(source: "pwa" | "native") {
  if (installAlreadyCounted()) return;
  markInstallCounted();
  void post("/api/app-install", { source }).catch(() => {});
}

/** One visit per device per day, including app opens. One download per device for life. */
export default function SiteTrafficTracker() {
  useEffect(() => {
    const day = baghdadDay();
    if (!alreadySent(`tabibee-visit-${day}`)) reportVisit();

    const native = /TabibeeApp/i.test(navigator.userAgent);
    if (native || isStandalonePwa()) reportInstall(native ? "native" : "pwa");

    const onInstalled = () => reportInstall("pwa");
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);

  return null;
}
