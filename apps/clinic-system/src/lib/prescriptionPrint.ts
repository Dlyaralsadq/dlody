export type RxPaper = "royal" | "cream" | "clinical" | "framed";
export type RxLogo = "clinic" | "tabibee" | "both" | "none";
export type RxPage = "a6" | "a5" | "a4";

export type RxPrintSettings = {
  paper: RxPaper;
  page: RxPage;
  logo: RxLogo;
  showDiagnosis: boolean;
  showQr: boolean;
  showLicense: boolean;
  showAddress: boolean;
  showPhone: boolean;
  showPatientExtra: boolean;
  showSignature: boolean;
  showWatermark: boolean;
  footerNote: string;
};

export const DEFAULT_RX_PRINT: RxPrintSettings = {
  paper: "royal",
  page: "a5",
  logo: "both",
  showDiagnosis: true,
  showQr: true,
  showLicense: true,
  showAddress: true,
  showPhone: true,
  showPatientExtra: false,
  showSignature: true,
  showWatermark: true,
  footerNote: "تم التوثيق رقمياً على منصة طبيبي · tabibee.com",
};

const STORAGE_PREFIX = "tabibee-rx-print:";

export function loadRxPrintSettings(doctorId: string): RxPrintSettings {
  if (typeof window === "undefined") return DEFAULT_RX_PRINT;
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + doctorId);
    if (!raw) return DEFAULT_RX_PRINT;
    const parsed = JSON.parse(raw) as Partial<RxPrintSettings>;
    return { ...DEFAULT_RX_PRINT, ...parsed };
  } catch {
    return DEFAULT_RX_PRINT;
  }
}

export function saveRxPrintSettings(doctorId: string, settings: RxPrintSettings) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_PREFIX + doctorId, JSON.stringify(settings));
}

export type RxPrintData = {
  doctorName: string;
  specialty: string;
  qualification?: string | null;
  licenseNumber?: string | null;
  phone?: string | null;
  address?: string | null;
  clinicLogoUrl?: string | null;
  tabibeeLogoUrl: string;
  patientName: string;
  patientPhone?: string | null;
  patientBlood?: string | null;
  visitNumber: string;
  visitDate: string;
  diagnosis: string;
  prescription: string;
  notes: string;
  qrUrl: string;
};

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function logoImg(src: string | null | undefined, alt: string) {
  if (!src) return "";
  return `<img class="logo" src="${esc(src)}" alt="${esc(alt)}" />`;
}

export function buildPrescriptionHtml(
  data: RxPrintData,
  settings: RxPrintSettings,
  autoPrint: boolean
) {
  const clinicLogo =
    settings.logo === "clinic" || settings.logo === "both"
      ? logoImg(data.clinicLogoUrl, data.doctorName)
      : "";
  const brandLogo =
    settings.logo === "tabibee" || settings.logo === "both"
      ? logoImg(data.tabibeeLogoUrl, "طبيبي")
      : "";

  const meta = [
    settings.showLicense && data.licenseNumber ? `إجازة ${esc(data.licenseNumber)}` : "",
    settings.showPhone && data.phone ? esc(data.phone) : "",
    settings.showAddress && data.address ? esc(data.address) : "",
  ].filter(Boolean);

  const patientExtra = settings.showPatientExtra
    ? [
        data.patientPhone ? `الهاتف ${esc(data.patientPhone)}` : "",
        data.patientBlood ? `فصيلة ${esc(data.patientBlood)}` : "",
      ].filter(Boolean).join(" · ")
    : "";

  const diagnosis = settings.showDiagnosis && data.diagnosis.trim()
    ? `<section class="block"><p class="lbl">التشخيص</p><p>${esc(data.diagnosis)}</p></section>`
    : "";
  const notes = data.notes.trim()
    ? `<section class="block"><p class="lbl">توصيات الطبيب</p><p>${esc(data.notes)}</p></section>`
    : "";
  const qr = settings.showQr
    ? `<img class="qr" src="${esc(data.qrUrl)}" alt="" />`
    : "";
  const signature = settings.showSignature
    ? `<div class="sign"><span class="sign-line"></span><span>توقيع الطبيب</span><strong>${esc(data.doctorName)}</strong></div>`
    : "";
  const watermark = settings.showWatermark
    ? `<div class="watermark">طبيبي</div>`
    : "";

  return `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="utf-8" />
  <title>وصفة طبية — ${esc(data.doctorName)}</title>
  <style>
    @page { size: ${settings.page === "a4" ? "A4" : settings.page === "a6" ? "A6" : "A5"}; margin: ${settings.page === "a6" ? "5mm" : "8mm"}; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      color: var(--ink);
      background: #e8edf3;
      font-family: Tahoma, "Segoe UI", Arial, sans-serif;
    }
    .sheet {
      position: relative;
      overflow: hidden;
      min-height: ${settings.page === "a4" ? "270mm" : settings.page === "a6" ? "128mm" : "190mm"};
      background: var(--paper);
      color: var(--ink);
    }
    .watermark {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 72px;
      font-weight: 800;
      letter-spacing: 0.2em;
      color: var(--mark);
      transform: rotate(-22deg);
      pointer-events: none;
    }
    .inner { position: relative; z-index: 1; padding: 0 0 22px; }
    .hdr {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 18px 22px;
      background: var(--header);
      color: var(--header-ink);
      border-bottom: 3px solid var(--line);
    }
    .logos { display: flex; align-items: center; gap: 8px; }
    .logo {
      width: 58px;
      height: 58px;
      object-fit: contain;
      background: var(--logo-well);
      border-radius: 14px;
      padding: 4px;
    }
    .doc { font-size: 22px; font-weight: 800; line-height: 1.3; }
    .spec { margin-top: 3px; font-size: 13px; opacity: 0.82; }
    .meta { margin-top: 6px; font-size: 11px; opacity: 0.75; }
    .pulse {
      height: 3px;
      background: linear-gradient(90deg, transparent, var(--line), transparent);
    }
    .who { padding: 16px 22px 0; }
    .patient {
      margin: 14px 22px 0;
      padding: 12px 14px;
      border: 1px solid var(--line-soft);
      border-radius: 14px;
      background: var(--panel);
      font-size: 13px;
    }
    .block { margin: 14px 22px 0; }
    .lbl {
      margin: 0 0 6px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.04em;
      color: var(--line);
    }
    .rx {
      white-space: pre-wrap;
      font-size: 15px;
      line-height: 1.85;
      font-weight: 700;
    }
    .ftr {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      margin: 22px 22px 0;
      padding-top: 14px;
      border-top: 1px dashed var(--line-soft);
      font-size: 11px;
      color: var(--muted);
    }
    .qr { width: 84px; height: 84px; border-radius: 10px; background: #fff; }
    .sign { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; min-width: 140px; }
    .sign-line { width: 140px; border-bottom: 1px solid var(--ink); height: 28px; }
    body.paper-royal {
      --ink: #0f172a; --muted: #64748b; --line: #38bdf8; --line-soft: #dbeafe;
      --paper: #ffffff; --header: #0b1220; --header-ink: #f8fafc;
      --panel: #f8fafc; --logo-well: #ffffff; --mark: rgba(2,132,199,.06);
    }
    body.paper-cream {
      --ink: #292524; --muted: #78716c; --line: #b45309; --line-soft: #e7d3b0;
      --paper: #fbf7ef; --header: transparent; --header-ink: #292524;
      --panel: rgba(255,255,255,.55); --logo-well: #fff; --mark: rgba(180,83,9,.06);
    }
    body.paper-cream .sheet { border: 1px solid #e7d3b0; box-shadow: inset 0 0 0 6px #fbf7ef, inset 0 0 0 7px #c4a574; }
    body.paper-cream .hdr { border-bottom: 1px solid #c4a574; }
    body.paper-clinical {
      --ink: #134e4a; --muted: #5f7d7a; --line: #0f766e; --line-soft: #ccfbf1;
      --paper: #ffffff; --header: #f0fdfa; --header-ink: #134e4a;
      --panel: #f0fdfa; --logo-well: #ffffff; --mark: rgba(15,118,110,.06);
    }
    body.paper-clinical .sheet { box-shadow: inset 8px 0 0 #0f766e; }
    body.paper-framed {
      --ink: #1e293b; --muted: #64748b; --line: #1d4ed8; --line-soft: #cbd5e1;
      --paper: #ffffff; --header: transparent; --header-ink: #1e293b;
      --panel: #f8fafc; --logo-well: #fff; --mark: rgba(29,78,216,.05);
    }
    body.paper-framed .sheet { box-shadow: inset 0 0 0 10px #fff, inset 0 0 0 12px #1e293b, inset 0 0 0 16px #fff, inset 0 0 0 17px #94a3b8; }
    body.page-a6 .doc { font-size: 16px; }
    body.page-a6 .spec, body.page-a6 .meta, body.page-a6 .patient, body.page-a6 .ftr { font-size: 11px; }
    body.page-a6 .hdr { gap: 8px; padding: 12px 14px; }
    body.page-a6 .logo { width: 40px; height: 40px; border-radius: 10px; }
    body.page-a6 .patient, body.page-a6 .block { margin-right: 14px; margin-left: 14px; }
    body.page-a6 .rx { font-size: 12px; line-height: 1.65; }
    body.page-a6 .qr { width: 62px; height: 62px; }
    body.page-a6 .watermark { font-size: 40px; }
    @media print {
      body { background: white; }
      .sheet { min-height: auto; }
      body.paper-cream .sheet { box-shadow: none; border: 2px solid #c4a574; }
      body.paper-framed .sheet { box-shadow: none; border: 3px double #1e293b; }
      body.paper-clinical .sheet { box-shadow: none; border-inline-start: 8px solid #0f766e; }
    }
  </style>
</head>
<body class="paper-${settings.paper} page-${settings.page}">
  <div class="sheet">
    ${watermark}
    <div class="inner">
      <header class="hdr">
        <div class="logos">${clinicLogo}${brandLogo}</div>
        <div>
          <div class="doc">${esc(data.doctorName)}</div>
          <div class="spec">${esc(data.specialty)}${data.qualification ? ` · ${esc(data.qualification)}` : ""}</div>
          ${meta.length ? `<div class="meta">${meta.join(" · ")}</div>` : ""}
        </div>
      </header>
      <div class="pulse"></div>
      <section class="patient">
        <strong>المراجع</strong> ${esc(data.patientName)}
        &nbsp;·&nbsp; <strong>التاريخ</strong> ${esc(data.visitDate)}
        &nbsp;·&nbsp; <strong>الزيارة</strong> ${esc(data.visitNumber)}
        ${patientExtra ? `<div style="margin-top:6px">${patientExtra}</div>` : ""}
      </section>
      ${diagnosis}
      <section class="block">
        <p class="lbl">الوصفة الطبية</p>
        <div class="rx">${esc(data.prescription.trim() || "—")}</div>
      </section>
      ${notes}
      <footer class="ftr">
        <div>
          <div>${esc(settings.footerNote || DEFAULT_RX_PRINT.footerNote)}</div>
          ${signature}
        </div>
        ${qr}
      </footer>
    </div>
  </div>
  ${autoPrint ? `<script>window.onload=function(){setTimeout(function(){window.print()},400)}</script>` : ""}
</body>
</html>`;
}
