"use client";

import { listRowStyle, listTileStyle } from "@/components/layout/AppNavRow";
import type { RxLogo, RxPage, RxPaper, RxPrintSettings } from "@/lib/prescriptionPrint";

const PAPERS: { id: RxPaper; ar: string; en: string }[] = [
  { id: "royal", ar: "عيادة ليلية أنيقة", en: "Night clinic" },
  { id: "cream", ar: "ورقة كريمية فاخرة", en: "Cream stationery" },
  { id: "clinical", ar: "عيادة حديثة هادئة", en: "Quiet clinic" },
  { id: "framed", ar: "إطار رسمي مزدوج", en: "Formal frame" },
];

const LOGOS: { id: RxLogo; ar: string; en: string }[] = [
  { id: "both", ar: "شعار العيادة وطبيبي", en: "Clinic and Tabibee" },
  { id: "clinic", ar: "شعار العيادة فقط", en: "Clinic logo" },
  { id: "tabibee", ar: "شعار طبيبي فقط", en: "Tabibee logo" },
  { id: "none", ar: "بدون شعار", en: "No logo" },
];

const PAGES: { id: RxPage; ar: string; en: string }[] = [
  { id: "a5", ar: "ورقة A5", en: "A5" },
  { id: "a4", ar: "ورقة A4", en: "A4" },
];

function Choice({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={
        active
          ? { ...listRowStyle, background: "linear-gradient(180deg, #38bdf8, #0284c7)", color: "#fff", border: "none" }
          : listRowStyle
      }
    >
      <span
        style={
          active
            ? { ...listTileStyle, background: "rgba(255,255,255,0.18)", color: "#fff", border: "none" }
            : listTileStyle
        }
      >
        {active ? "✓" : ""}
      </span>
      <span className="min-w-0 flex-1 text-[15px] font-semibold" style={{ color: active ? "#fff" : "var(--text-1)" }}>
        {label}
      </span>
    </button>
  );
}

export default function PrescriptionPrintStudio({
  ar,
  settings,
  onChange,
  previewHtml,
  clinicLogoAvailable,
}: {
  ar: boolean;
  settings: RxPrintSettings;
  onChange: (next: RxPrintSettings) => void;
  previewHtml: string;
  clinicLogoAvailable: boolean;
}) {
  function patch(partial: Partial<RxPrintSettings>) {
    onChange({ ...settings, ...partial });
  }

  const toggles: { key: keyof RxPrintSettings; ar: string; en: string }[] = [
    { key: "showDiagnosis", ar: "إظهار التشخيص", en: "Show diagnosis" },
    { key: "showQr", ar: "رمز التحقق", en: "Verification code" },
    { key: "showLicense", ar: "رقم الإجازة", en: "License number" },
    { key: "showPhone", ar: "هاتف العيادة", en: "Clinic phone" },
    { key: "showAddress", ar: "عنوان العيادة", en: "Clinic address" },
    { key: "showPatientExtra", ar: "هاتف المريض وفصيلة الدم", en: "Patient phone and blood type" },
    { key: "showSignature", ar: "خانة التوقيع", en: "Signature line" },
    { key: "showWatermark", ar: "علامة مائية خفيفة", en: "Light watermark" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className="text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>{ar ? "شكل الورقة" : "Paper"}</p>
        {PAPERS.map((paper) => (
          <Choice
            key={paper.id}
            active={settings.paper === paper.id}
            label={ar ? paper.ar : paper.en}
            onClick={() => patch({ paper: paper.id })}
          />
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>{ar ? "مقاس الورقة" : "Size"}</p>
        {PAGES.map((page) => (
          <Choice
            key={page.id}
            active={settings.page === page.id}
            label={ar ? page.ar : page.en}
            onClick={() => patch({ page: page.id })}
          />
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>{ar ? "الشعار" : "Logo"}</p>
        {!clinicLogoAvailable && (
          <p className="text-xs" style={{ color: "var(--text-3)" }}>
            {ar ? "أضف شعار العيادة من الإعدادات ليظهر على الورقة." : "Add the clinic logo in settings to place it on the sheet."}
          </p>
        )}
        {LOGOS.map((logo) => (
          <Choice
            key={logo.id}
            active={settings.logo === logo.id}
            label={ar ? logo.ar : logo.en}
            onClick={() => patch({ logo: logo.id })}
          />
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>{ar ? "ما يظهر على الورقة" : "On the sheet"}</p>
        {toggles.map((item) => (
          <Choice
            key={item.key}
            active={Boolean(settings[item.key])}
            label={ar ? item.ar : item.en}
            onClick={() => patch({ [item.key]: !settings[item.key] })}
          />
        ))}
      </div>

      <label className="flex flex-col gap-2">
        <span className="text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>{ar ? "سطر أسفل الورقة" : "Footer line"}</span>
        <input
          value={settings.footerNote}
          onChange={(e) => patch({ footerNote: e.target.value.slice(0, 140) })}
          className="form-input"
        />
      </label>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-200">
        <iframe
          title={ar ? "معاينة الوصفة" : "Prescription preview"}
          srcDoc={previewHtml}
          className="h-[540px] w-full bg-white"
        />
      </div>
    </div>
  );
}
