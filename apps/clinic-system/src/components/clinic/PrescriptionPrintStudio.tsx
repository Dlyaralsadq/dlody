"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { saveRxTemplate, type RxLogo, type RxPage, type RxPaper, type RxPrintSettings } from "@/lib/prescriptionPrint";

const PAPERS: { id: RxPaper; ar: string; en: string }[] = [
  { id: "royal", ar: "ليلية", en: "Night" },
  { id: "cream", ar: "كريمية", en: "Cream" },
  { id: "clinical", ar: "حديثة", en: "Modern" },
  { id: "framed", ar: "رسمية", en: "Formal" },
];

const LOGOS: { id: RxLogo; ar: string; en: string }[] = [
  { id: "both", ar: "العيادة وطبيبي", en: "Both" },
  { id: "clinic", ar: "العيادة", en: "Clinic" },
  { id: "tabibee", ar: "طبيبي", en: "Tabibee" },
  { id: "none", ar: "بدون", en: "None" },
];

const PAGES: { id: RxPage; ar: string; en: string }[] = [
  { id: "a6", ar: "A6", en: "A6" },
  { id: "a5", ar: "A5", en: "A5" },
  { id: "a4", ar: "A4", en: "A4" },
];

function Chip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  const style: CSSProperties = {
    padding: "4px 8px",
    borderRadius: 999,
    border: active ? "none" : "1px solid var(--border)",
    background: active ? "linear-gradient(180deg, #38bdf8, #0284c7)" : "var(--bg-card-raised)",
    color: active ? "#fff" : "var(--text-1)",
    fontSize: 12,
    fontWeight: 600,
    lineHeight: 1.4,
    cursor: "pointer",
  };
  return (
    <button type="button" onClick={onClick} style={style}>
      {label}
    </button>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-3)", marginBottom: 6 }}>{title}</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{children}</div>
    </div>
  );
}

export default function PrescriptionPrintStudio({
  ar,
  settings,
  onChange,
  previewHtml,
  clinicLogoAvailable,
  doctorId,
  templateUrl,
  onTemplateChange,
}: {
  ar: boolean;
  settings: RxPrintSettings;
  onChange: (next: RxPrintSettings) => void;
  previewHtml: string;
  clinicLogoAvailable: boolean;
  doctorId: string;
  templateUrl: string | null;
  onTemplateChange: (url: string | null) => void;
}) {
  function patch(partial: Partial<RxPrintSettings>) {
    onChange({ ...settings, ...partial });
  }

  const toggles: { key: keyof RxPrintSettings; ar: string; en: string }[] = [
    { key: "showDiagnosis", ar: "التشخيص", en: "Diagnosis" },
    { key: "showQr", ar: "رمز التحقق", en: "Code" },
    { key: "showLicense", ar: "الإجازة", en: "License" },
    { key: "showPhone", ar: "هاتف العيادة", en: "Phone" },
    { key: "showAddress", ar: "العنوان", en: "Address" },
    { key: "showPatientExtra", ar: "بيانات المريض", en: "Patient" },
    { key: "showSignature", ar: "التوقيع", en: "Signature" },
    { key: "showWatermark", ar: "العلامة المائية", en: "Watermark" },
    { key: "showDoctorName", ar: "اسم الطبيب", en: "Doctor name" },
  ];

  const [templateNote, setTemplateNote] = useState("");

  async function uploadTemplate(file: File) {
    setTemplateNote("");
    if (!file.type.startsWith("image/")) {
      setTemplateNote(ar ? "ارفع صورة للورقة، مثل JPG أو PNG." : "Upload an image of the sheet, such as JPG or PNG.");
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const maxEdge = 1400;
      const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas");
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close?.();
      const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
      if (dataUrl.length > 1_800_000) {
        setTemplateNote(ar ? "الصورة كبيرة. جرّب صورة أوضح وأصغر." : "That image is too large. Try a smaller one.");
        return;
      }
      saveRxTemplate(doctorId, dataUrl);
      onTemplateChange(dataUrl);
      patch({ useOwnTemplate: true });
    } catch {
      setTemplateNote(ar ? "تعذر حفظ النموذج على هذا الجهاز." : "Could not save the template on this device.");
    }
  }

  function clearTemplate() {
    saveRxTemplate(doctorId, null);
    onTemplateChange(null);
    patch({ useOwnTemplate: false });
    setTemplateNote("");
  }

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(210px, 250px) minmax(0, 1fr)",
        gap: 12,
        height: "calc(90vh - 210px)",
        minHeight: 360,
      }}
    >
      <div
        style={{
          overflow: "auto",
          border: "1px solid var(--border)",
          borderRadius: 16,
          background: "var(--bg-surface)",
          padding: 12,
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <Group title={ar ? "نموذج الورقة" : "Sheet template"}>
          <label style={{ padding: "4px 8px", borderRadius: 999, border: "1px solid var(--border)", background: "var(--bg-card-raised)", color: "var(--text-1)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
            {ar ? "رفع نموذجي" : "Upload mine"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void uploadTemplate(file);
              }}
            />
          </label>
          {templateUrl && (
            <Chip
              active={settings.useOwnTemplate}
              label={ar ? "نموذجي" : "My sheet"}
              onClick={() => patch({ useOwnTemplate: !settings.useOwnTemplate })}
            />
          )}
          {templateUrl && (
            <button type="button" onClick={clearTemplate} style={{ padding: "4px 8px", borderRadius: 999, border: "1px solid var(--border)", background: "transparent", color: "var(--text-3)", fontSize: 12, cursor: "pointer" }}>
              {ar ? "حذف" : "Remove"}
            </button>
          )}
        </Group>
        {templateNote && (
          <p style={{ fontSize: 11, color: "var(--text-3)", lineHeight: 1.5 }}>{templateNote}</p>
        )}
        <Group title={ar ? "شكل الورقة" : "Paper"}>
          {PAPERS.map((paper) => (
            <Chip
              key={paper.id}
              active={settings.paper === paper.id}
              label={ar ? paper.ar : paper.en}
              onClick={() => patch({ paper: paper.id })}
            />
          ))}
        </Group>
        <Group title={ar ? "المقاس" : "Size"}>
          {PAGES.map((page) => (
            <Chip
              key={page.id}
              active={settings.page === page.id}
              label={ar ? page.ar : page.en}
              onClick={() => patch({ page: page.id })}
            />
          ))}
        </Group>
        <Group title={ar ? "الشعار" : "Logo"}>
          {LOGOS.map((logo) => (
            <Chip
              key={logo.id}
              active={settings.logo === logo.id}
              label={ar ? logo.ar : logo.en}
              onClick={() => patch({ logo: logo.id })}
            />
          ))}
        </Group>
        {!clinicLogoAvailable && (
          <p style={{ fontSize: 11, color: "var(--text-3)", lineHeight: 1.5 }}>
            {ar ? "أضف شعار العيادة من الإعدادات ليظهر هنا." : "Add the clinic logo in settings."}
          </p>
        )}
        <Group title={ar ? "يظهر على الورقة" : "Shown on the sheet"}>
          {toggles.map((item) => (
            <Chip
              key={item.key}
              active={Boolean(settings[item.key])}
              label={ar ? item.ar : item.en}
              onClick={() => patch({ [item.key]: !settings[item.key] })}
            />
          ))}
        </Group>
        <label>
          <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-3)", marginBottom: 6 }}>
            {ar ? "سطر الأسفل" : "Footer"}
          </p>
          <input
            value={settings.footerNote}
            onChange={(e) => patch({ footerNote: e.target.value.slice(0, 140) })}
            className="form-input"
            style={{ fontSize: 12, padding: "6px 8px" }}
          />
        </label>
      </div>

      <div
        style={{
          minWidth: 0,
          minHeight: 0,
          overflow: "hidden",
          borderRadius: 16,
          background: "#e8edf3",
          border: "1px solid var(--border)",
        }}
      >
        <iframe
          key={previewHtml}
          title={ar ? "معاينة الوصفة" : "Prescription preview"}
          srcDoc={previewHtml}
          style={{ width: "100%", height: "100%", border: 0, background: "#e8edf3" }}
        />
      </div>
    </div>
  );
}
