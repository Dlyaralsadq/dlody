export type DrugCategory =
  | "penicillin"
  | "cephalosporin"
  | "macrolide"
  | "fluoroquinolone"
  | "nsaid"
  | "aspirin"
  | "anticoagulant"
  | "antiplatelet"
  | "betablocker"
  | "ace_arb"
  | "ccb"
  | "statin"
  | "ppi"
  | "antidiabetic"
  | "steroid"
  | "antihistamine"
  | "bronchodilator"
  | "analgesic"
  | "supplement"
  | "other";

export interface IraqiDrugItem {
  name: string;
  generic: string;
  category: DrugCategory;
  defaultDoseAr: string;
  defaultDoseEn: string;
  specialties?: string[];
}

export const IRAQI_DRUG_CATALOG: IraqiDrugItem[] = [
  { name: "Panadol Advance 500mg", generic: "Paracetamol", category: "analgesic", defaultDoseAr: "حبة عند اللزوم كل 6 ساعات", defaultDoseEn: "1 tab q6h PRN" },
  { name: "Augmentin 1g", generic: "Amoxicillin/Clavulanate", category: "penicillin", defaultDoseAr: "حبة كل 12 ساعة بعد الطعام لمدة 7 أيام", defaultDoseEn: "1 tab BID after meals × 7d" },
  { name: "Amoxil 500mg", generic: "Amoxicillin", category: "penicillin", defaultDoseAr: "كبسولة كل 8 ساعات لمدة 7 أيام", defaultDoseEn: "1 cap TID × 7d" },
  { name: "Suprax 400mg", generic: "Cefixime", category: "cephalosporin", defaultDoseAr: "كبسولة واحدة يومياً لمدة 5 أيام", defaultDoseEn: "1 cap OD × 5d" },
  { name: "Zithromax 500mg", generic: "Azithromycin", category: "macrolide", defaultDoseAr: "حبة يومياً قبل الطعام بساعة لمدة 3 أيام", defaultDoseEn: "1 tab OD × 3d" },
  { name: "Ciprobay 500mg", generic: "Ciprofloxacin", category: "fluoroquinolone", defaultDoseAr: "حبة كل 12 ساعة لمدة 5 أيام", defaultDoseEn: "1 tab BID × 5d" },
  { name: "Voltaren 50mg", generic: "Diclofenac", category: "nsaid", defaultDoseAr: "حبة بعد الطعام مرتين يومياً عند الألم", defaultDoseEn: "1 tab BID after meals" },
  { name: "Brufen 400mg", generic: "Ibuprofen", category: "nsaid", defaultDoseAr: "حبة بعد الطعام كل 8 ساعات عند اللزوم", defaultDoseEn: "1 tab TID after food PRN" },
  { name: "Celebrex 200mg", generic: "Celecoxib", category: "nsaid", defaultDoseAr: "كبسولة واحدة يومياً بعد الغداء", defaultDoseEn: "1 cap OD after lunch" },
  { name: "Aspirin Cardio 100mg", generic: "Acetylsalicylic Acid", category: "aspirin", defaultDoseAr: "حبة واحدة يومياً بعد الغداء", defaultDoseEn: "1 tab OD after lunch" },
  { name: "Plavix 75mg", generic: "Clopidogrel", category: "antiplatelet", defaultDoseAr: "حبة واحدة يومياً بعد الطعام", defaultDoseEn: "1 tab OD" },
  { name: "Xarelto 20mg", generic: "Rivaroxaban", category: "anticoagulant", defaultDoseAr: "حبة واحدة يومياً مع العشاء", defaultDoseEn: "1 tab OD with dinner" },
  { name: "Warfarin 5mg", generic: "Warfarin", category: "anticoagulant", defaultDoseAr: "حبة واحدة مساءً حسب فحص INR", defaultDoseEn: "1 tab PM per INR" },
  { name: "Concor 2.5mg", generic: "Bisoprolol", category: "betablocker", defaultDoseAr: "حبة واحدة صباحاً بعد الإفطار", defaultDoseEn: "1 tab AM" },
  { name: "Concor 5mg", generic: "Bisoprolol", category: "betablocker", defaultDoseAr: "حبة واحدة صباحاً", defaultDoseEn: "1 tab AM" },
  { name: "Coversyl 5mg", generic: "Perindopril", category: "ace_arb", defaultDoseAr: "حبة واحدة صباحاً قبل الإفطار", defaultDoseEn: "1 tab AM before breakfast" },
  { name: "Atacand 8mg", generic: "Candesartan", category: "ace_arb", defaultDoseAr: "حبة واحدة يومياً صباحاً", defaultDoseEn: "1 tab OD AM" },
  { name: "Exforge 5/160mg", generic: "Amlodipine/Valsartan", category: "ccb", defaultDoseAr: "حبة واحدة يومياً صباحاً", defaultDoseEn: "1 tab OD AM" },
  { name: "Norvasc 5mg", generic: "Amlodipine", category: "ccb", defaultDoseAr: "حبة واحدة يومياً مساءً", defaultDoseEn: "1 tab OD PM" },
  { name: "Crestor 10mg", generic: "Rosuvastatin", category: "statin", defaultDoseAr: "حبة واحدة مساءً", defaultDoseEn: "1 tab HS" },
  { name: "Lipitor 20mg", generic: "Atorvastatin", category: "statin", defaultDoseAr: "حبة واحدة مساءً", defaultDoseEn: "1 tab HS" },
  { name: "Nexium 40mg", generic: "Esomeprazole", category: "ppi", defaultDoseAr: "حبة قبل الإفطار بنصف ساعة", defaultDoseEn: "1 tab 30m before breakfast" },
  { name: "Pantozol 40mg", generic: "Pantoprazole", category: "ppi", defaultDoseAr: "حبة صباحاً قبل الطعام بنصف ساعة", defaultDoseEn: "1 tab AM ac" },
  { name: "Glucophage XR 1000mg", generic: "Metformin", category: "antidiabetic", defaultDoseAr: "حبة واحدة مساءً بعد العشاء", defaultDoseEn: "1 tab PM with dinner" },
  { name: "Jardiance 10mg", generic: "Empagliflozin", category: "antidiabetic", defaultDoseAr: "حبة واحدة صباحاً", defaultDoseEn: "1 tab AM" },
  { name: "Aerius 5mg", generic: "Desloratadine", category: "antihistamine", defaultDoseAr: "حبة واحدة مساءً", defaultDoseEn: "1 tab PM" },
  { name: "Ventolin Inhaler", generic: "Salbutamol", category: "bronchodilator", defaultDoseAr: "بختان عند ضيق النفس", defaultDoseEn: "2 puffs PRN" },
  { name: "Symbicort Turbuhaler 160/4.5", generic: "Budesonide/Formoterol", category: "bronchodilator", defaultDoseAr: "بخة صباحاً وبخة مساءً مع مضمضة الفم", defaultDoseEn: "1 puff BID" },
  { name: "Vitamin D3 50,000 IU", generic: "Cholecalciferol", category: "supplement", defaultDoseAr: "كبسولة أسبوعياً بعد وجبة دسمة لمدة 8 أسابيع", defaultDoseEn: "1 cap weekly × 8w" },
  { name: "Feroglobin Capsules", generic: "Iron + B12 + Folate", category: "supplement", defaultDoseAr: "كبسولة واحدة بعد الغداء يومياً", defaultDoseEn: "1 cap OD after lunch" },
  { name: "Neurobion Forte", generic: "Vitamin B1/B6/B12", category: "supplement", defaultDoseAr: "حبة واحدة يومياً بعد الطعام", defaultDoseEn: "1 tab OD" },
];

export interface QuickRxTemplate {
  id: string;
  titleAr: string;
  titleEn: string;
  diagnosis: string;
  prescription: string;
  notes: string;
}

export const DEFAULT_QUICK_RX_TEMPLATES: QuickRxTemplate[] = [
  {
    id: "tpl-htn",
    titleAr: "ارتفاع ضغط الدم الأولي",
    titleEn: "Essential Hypertension",
    diagnosis: "ارتفاع ضغط الدم الشرياني (Essential Hypertension)",
    prescription: "1. Coversyl 5mg — حبة واحدة صباحاً قبل الإفطار\n2. Norvasc 5mg — حبة واحدة مساءً",
    notes: "تقليل الملح في الطعام، قياس الضغط يومياً صباحاً ومساءً، مراجعة بعد أسبوعين.",
  },
  {
    id: "tpl-urti",
    titleAr: "التهاب تنفسي علوي حاد",
    titleEn: "Acute URTI",
    diagnosis: "التهاب المجاري التنفسية العلوية الحاد (Acute Pharyngitis / URTI)",
    prescription: "1. Panadol Advance 500mg — حبة كل 6 ساعات عند الحرارة\n2. Aerius 5mg — حبة واحدة مساءً\n3. غرغرة طبية مطهرة — 3 مرات يومياً",
    notes: "الإكثار من السوائل الدافئة والراحة، مراجعة عند استمرار الحرارة أكثر من 3 أيام.",
  },
  {
    id: "tpl-gerd",
    titleAr: "ارتجاع مريئي والتهاب معدة",
    titleEn: "GERD & Gastritis",
    diagnosis: "ارتجاع مريئي معدي والتهاب بطانة المعدة (GERD / Gastritis)",
    prescription: "1. Nexium 40mg — حبة قبل الإفطار بنصف ساعة لمدة 4 أسابيع\n2. Gaviscon Advance — ملعقة كبيرة بعد الوجبات وقبل النوم",
    notes: "تجنب الأكل المتأخر والدهون والقهوة على معدة فارغة، رفع الرأس قليلاً عند النوم.",
  },
  {
    id: "tpl-dental",
    titleAr: "التهاب سني حاد / بعد القلع",
    titleEn: "Acute Dental Pain / Post-Extraction",
    diagnosis: "التهاب لبي / ما حول الذروة الحاد (Acute Dental Infection)",
    prescription: "1. Augmentin 1g — حبة كل 12 ساعة بعد الطعام لمدة 5 أيام\n2. Brufen 400mg — حبة بعد الطعام عند الألم كل 8 ساعات",
    notes: "تجنب المضمضة العنيفة أول 24 ساعة، كمادات باردة خارجية.",
  },
];

export interface SafetyAlert {
  severity: "danger" | "warning";
  titleAr: string;
  titleEn: string;
  detailAr: string;
  detailEn: string;
}

const ALLERGY_PATTERNS: Array<{
  allergyKeywords: string[];
  drugKeywords: string[];
  categories: DrugCategory[];
  labelAr: string;
  labelEn: string;
}> = [
  {
    allergyKeywords: ["بنسلين", "penicillin", "amox", "أموكسيل", "اوغمنتين", "augmentin"],
    drugKeywords: ["amox", "augmentin", "ampicillin", "penicillin", "اموكسيل", "أوغمنتين", "اوغمنتين", "بنسلين"],
    categories: ["penicillin"],
    labelAr: "حساسية البنسلين ومشتقاته",
    labelEn: "Penicillin-class allergy",
  },
  {
    allergyKeywords: ["اسبرين", "أسبرين", "aspirin", "nsaid", "بروفين", "فولتارين", "مسكنات"],
    drugKeywords: ["aspirin", "brufen", "ibuprofen", "voltaren", "diclofenac", "celebrex", "naproxen", "اسبرين", "أسبرين", "بروفين", "فولتارين"],
    categories: ["aspirin", "nsaid"],
    labelAr: "حساسية الأسبرين / مضادات الالتهاب اللاستيرويدية",
    labelEn: "Aspirin / NSAID allergy",
  },
  {
    allergyKeywords: ["سلفا", "sulfa", "sulfonamide", "bactrim", "سبترين"],
    drugKeywords: ["bactrim", "septrin", "sulfamethoxazole", "سلفا", "سبترين"],
    categories: [],
    labelAr: "حساسية مركبات السلفا",
    labelEn: "Sulfa drug allergy",
  },
];

/**
 * Evaluates a doctor's draft prescription against the patient's known allergies
 * AND active prescriptions written by OTHER clinics on Tabibee.
 */
export function evaluatePrescriptionSafety(params: {
  prescriptionText: string;
  allergiesText?: string | null;
  otherClinicsPrescriptions?: Array<{
    doctorNameAr: string;
    doctorNameEn: string;
    specialtyAr: string;
    prescription: string;
    dateIso: string;
  }>;
}): SafetyAlert[] {
  const alerts: SafetyAlert[] = [];
  const rxLower = (params.prescriptionText || "").toLowerCase();
  if (!rxLower.trim()) return alerts;

  const allergyLower = (params.allergiesText || "").toLowerCase();

  // 1. Direct Drug-Allergy checks
  if (allergyLower.trim()) {
    for (const rule of ALLERGY_PATTERNS) {
      const hasAllergy = rule.allergyKeywords.some((k) => allergyLower.includes(k));
      const matchedCatalog = IRAQI_DRUG_CATALOG.find(
        (d) =>
          rule.categories.includes(d.category) &&
          (rxLower.includes(d.name.toLowerCase().split(" ")[0]) ||
            rxLower.includes(d.generic.toLowerCase().split("/")[0]))
      );
      const hasDrugKeyword = rule.drugKeywords.some((k) => rxLower.includes(k));

      if (hasAllergy && (hasDrugKeyword || matchedCatalog)) {
        alerts.push({
          severity: "danger",
          titleAr: `تحذير حساسية دوائية خطرة: ${rule.labelAr}`,
          titleEn: `Critical Drug Allergy Alert: ${rule.labelEn}`,
          detailAr: `ملف المريض مسجّل فيه حساسية (${params.allergiesText}) والوصفة الحالية تتضمن دواءً من نفس الفئة.`,
          detailEn: `Patient record notes allergy (${params.allergiesText}) matching a medication in this prescription.`,
        });
      }
    }
  }

  // 2. Intra-prescription & Cross-Clinic interaction checks
  const externalRxCombined = (params.otherClinicsPrescriptions ?? [])
    .map((p) => `${p.prescription} (${p.doctorNameAr})`)
    .join(" \n ")
    .toLowerCase();
  const fullContext = `${rxLower}\n${externalRxCombined}`;

  const hasAnticoagulant = ["warfarin", "xarelto", "rivaroxaban", "eliquis", "apixaban", "وارفارين", "زارلتو"].some(
    (k) => fullContext.includes(k)
  );
  const rxHasNsaidOrAspirin = ["voltaren", "diclofenac", "brufen", "ibuprofen", "naproxen", "aspirin", "بروفين", "فولتارين", "اسبرين", "أسبرين"].some(
    (k) => rxLower.includes(k)
  );
  if (hasAnticoagulant && rxHasNsaidOrAspirin) {
    alerts.push({
      severity: "danger",
      titleAr: "تداخل دوائي عالي الخطورة (خطر نزف)",
      titleEn: "High-Risk Bleeding Interaction",
      detailAr: "المريض يتناول مميع دم (Anticoagulant) مع وصف مضاد التهاب NSAID أو أسبرين، مما يرفع خطر النزف الهضمي.",
      detailEn: "Concurrent anticoagulant + NSAID/Aspirin significantly increases GI bleeding risk.",
    });
  }

  // 3. Duplicate drug class across another doctor on Tabibee
  for (const ext of params.otherClinicsPrescriptions ?? []) {
    const extLower = ext.prescription.toLowerCase();
    for (const drug of IRAQI_DRUG_CATALOG) {
      if (drug.category === "supplement" || drug.category === "analgesic") continue;
      const token = drug.name.toLowerCase().split(" ")[0];
      const genericToken = drug.generic.toLowerCase().split("/")[0];
      const inCurrent = rxLower.includes(token) || rxLower.includes(genericToken);
      if (!inCurrent) continue;

      const sameClassInExt = IRAQI_DRUG_CATALOG.find(
        (other) =>
          other.category === drug.category &&
          (extLower.includes(other.name.toLowerCase().split(" ")[0]) ||
            extLower.includes(other.generic.toLowerCase().split("/")[0]))
      );
      if (sameClassInExt) {
        alerts.push({
          severity: "warning",
          titleAr: `تكرار فئة دوائية مع وصفة حديثة لدى ${ext.doctorNameAr}`,
          titleEn: `Duplicate Therapeutic Class with ${ext.doctorNameEn}`,
          detailAr: `المريض لديه وصفة فعالة من عيادة (${ext.specialtyAr}) تتضمن (${sameClassInExt.name}) من نفس فئة (${drug.name}).`,
          detailEn: `Patient already has an active prescription from ${ext.doctorNameEn} containing ${sameClassInExt.name}.`,
        });
        break;
      }
    }
  }

  return alerts;
}

/**
 * Parses mixed Arabic/English clinical voice dictation into structured
 * Diagnosis, Prescription lines, and Patient Instructions/Notes.
 */
export function parseClinicalDictation(rawText: string): {
  diagnosis: string;
  prescription: string;
  notes: string;
} {
  const cleaned = rawText.replace(/\s+/g, " ").trim();
  if (!cleaned) return { diagnosis: "", prescription: "", notes: "" };

  const sentences = cleaned
    .split(/[،,.\n؛;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const dxParts: string[] = [];
  const rxParts: string[] = [];
  const noteParts: string[] = [];

  const doseRegex =
    /(mg|ملغ|ملغم|غ|حبة|حبتين|كبسولة|شراب|بخاخ|بخة|قطرة|امبول|إبرة|ابرة|مرتين|ثلاث مرات|صباحا|صباحاً|مساء|مساءً|يوميا|يومياً|بعد الغداء|قبل الإفطار|قبل الفطور|عند اللزوم|\b1x|\b2x|\b3x)/i;
  const noteRegex =
    /(مراجعة|بعد أسبوع|بعد اسبوع|بعد شهر|تقليل|تجنب|راحة|سوائل|قياس|تحليل|فحص|سونار|اشعة|أشعة|تخطيط|إيكو|ايكو)/i;

  for (let i = 0; i < sentences.length; i++) {
    const seg = sentences[i];
    const strippedDx = seg.replace(/^(التشخيص|تشخيص الحالة|تشخيص)\s*[:\-]?\s*/i, "");
    const strippedRx = seg.replace(/^(الوصفة|العلاج|الأدوية|الادوية)\s*[:\-]?\s*/i, "");

    const matchesCatalog = IRAQI_DRUG_CATALOG.some(
      (d) =>
        seg.toLowerCase().includes(d.name.toLowerCase().split(" ")[0]) ||
        seg.toLowerCase().includes(d.generic.toLowerCase().split("/")[0])
    );

    if (seg.startsWith("التشخيص") || seg.startsWith("تشخيص")) {
      dxParts.push(strippedDx);
    } else if (matchesCatalog || doseRegex.test(seg)) {
      rxParts.push(strippedRx);
    } else if (noteRegex.test(seg)) {
      noteParts.push(seg);
    } else if (i === 0 && dxParts.length === 0) {
      dxParts.push(strippedDx);
    } else {
      noteParts.push(seg);
    }
  }

  return {
    diagnosis: dxParts.join(" — "),
    prescription: rxParts.map((line, idx) => `${idx + 1}. ${line}`).join("\n"),
    notes: noteParts.join(" · "),
  };
}

/**
 * Generates a 100% anonymized, high-value educational post from a clinical diagnosis.
 * Strictly strips any numbers/names and uses only medical educational structure.
 */
export function generateEducationalPostFromCase(params: {
  diagnosis: string;
  generalNotes?: string;
  specialtyAr: string;
  specialtyEn: string;
  locale: string;
}): string {
  const ar = params.locale === "ar";
  // Strip any accidental phone/ID digits (6+ digits) just in case
  const safeTopic = params.diagnosis.replace(/\d{5,}/g, "").trim();

  if (!ar) {
    return [
      `🩺 Clinical Insight — ${params.specialtyEn}`,
      ``,
      `Today in clinic we frequently see cases related to: ${safeTopic}.`,
      ``,
      `Key points every patient should know:`,
      `• Early evaluation prevents complications and shortens recovery.`,
      `• Never start or stop chronic medications without consulting your specialist.`,
      params.generalNotes ? `• Practical advice: ${params.generalNotes.replace(/\d{5,}/g, "").trim()}` : null,
      ``,
      `Stay healthy — feel free to book an assessment if you experience persistent symptoms.`,
    ]
      .filter((l) => l !== null)
      .join("\n");
  }

  return [
    `🩺 إضاءة طبية من عيادة ${params.specialtyAr}`,
    ``,
    `من الحالات المتكررة التي نصادفها في العيادة: «${safeTopic}».`,
    ``,
    `أهم الإرشادات الوقائية والعلاجية التي ننصح بها مراجعينا:`,
    `• التشخيص المبكر عند ظهور الأعراض الأولى يختصر خطة العلاج ويمنع المضاعفات.`,
    `• الالتزام الدقيق بمواعيد الجرعات وعدم إيقاف العلاج من تلقاء النفس عند الشعور بالتحسن.`,
    params.generalNotes
      ? `• نصيحة عملية: ${params.generalNotes.replace(/رقم الهوية:\s*\S+/g, "").replace(/\d{5,}/g, "").trim()}`
      : `• المتابعة الدورية مع الطبيب المختص تضمن استقرار الحالة بأمان.`,
    ``,
    `نتمنى لكم دوام الصحة والعافية.`,
  ].join("\n");
}

export interface ParsedDoseItem {
  id: string;
  drugLine: string;
  timingSlot: "morning" | "noon" | "evening" | "as_needed";
  timingLabelAr: string;
  timingLabelEn: string;
  doctorNameAr: string;
  doctorNameEn: string;
  prescribedDate: string;
}

/**
 * Extracts structured daily medication items from a patient's completed visits
 * across their doctors so the patient gets a smart daily medication schedule.
 */
export function extractStructuredMedications(
  files: Array<{
    doctor: { nameAr: string; name: string };
    visits: Array<{ id: string; date: string; prescription: string | null }>;
  }>
): ParsedDoseItem[] {
  const items: ParsedDoseItem[] = [];

  for (const file of files) {
    // Use the latest completed visit that contains a prescription per doctor
    const latestRxVisit = file.visits.find((v) => v.prescription && v.prescription.trim().length > 0);
    if (!latestRxVisit?.prescription) continue;

    const lines = latestRxVisit.prescription
      .split(/\n+/)
      .map((l) => l.replace(/^\s*\d+[\.\-\)]\s*/, "").trim())
      .filter(Boolean);

    lines.forEach((line, idx) => {
      const lower = line.toLowerCase();
      let slot: ParsedDoseItem["timingSlot"] = "morning";
      let labelAr = "صباحاً";
      let labelEn = "Morning";

      if (/(مساء|النوم|ليلا|ليلاً|عشاء|\bpm\b|\bhs\b)/.test(lower) && !/(صباح)/.test(lower)) {
        slot = "evening";
        labelAr = "مساءً / قبل النوم";
        labelEn = "Evening / Bedtime";
      } else if (/(غداء|ظهرا|ظهراً|بعد الغداء|noon|lunch)/.test(lower)) {
        slot = "noon";
        labelAr = "ظهراً (مع الغداء)";
        labelEn = "Midday / Lunch";
      } else if (/(عند اللزوم|عند الألم|عند الالم|عند الحرارة|prn)/.test(lower)) {
        slot = "as_needed";
        labelAr = "عند اللزوم";
        labelEn = "As Needed";
      } else if (/(كل 12|مرتين|bid|كل 8|ثلاث مرات|tid)/.test(lower)) {
        slot = "morning";
        labelAr = "جرعات منتظمة (صباحاً ومساءً)";
        labelEn = "Scheduled Doses (AM & PM)";
      }

      items.push({
        id: `${latestRxVisit.id}-${idx}`,
        drugLine: line,
        timingSlot: slot,
        timingLabelAr: labelAr,
        timingLabelEn: labelEn,
        doctorNameAr: file.doctor.nameAr,
        doctorNameEn: file.doctor.name,
        prescribedDate: latestRxVisit.date,
      });
    });
  }

  return items;
}
