export interface BiomarkerSpec {
  key: string;
  labelAr: string;
  labelEn: string;
  unit: string;
  refMin: number;
  refMax: number;
  aliases: string[];
  explainNormalAr: string;
  explainHighAr: string;
  explainLowAr: string;
  explainNormalEn: string;
  explainHighEn: string;
  explainLowEn: string;
}

export const LAB_BIOMARKERS: BiomarkerSpec[] = [
  {
    key: "hba1c",
    labelAr: "السكر التراكمي (HbA1c)",
    labelEn: "HbA1c (Glycated Hemoglobin)",
    unit: "%",
    refMin: 4.0,
    refMax: 5.7,
    aliases: ["hba1c", "a1c", "التراكمي", "السكر التراكمي"],
    explainNormalAr: "ضمن المعدل الطبيعي لمعدل السكر خلال آخر 3 أشهر.",
    explainHighAr: "أعلى من المعدل الطبيعي؛ يُنصح بمراجعة طبيب الباطنية/الغدد لتنظيم الحمية أو العلاج.",
    explainLowAr: "أقل من المعتاد؛ راجع طبيبك للتأكد من عدم وجود نوبات هبوط سكر.",
    explainNormalEn: "Within normal 3-month average blood glucose range.",
    explainHighEn: "Above normal range; review glucose control plan with your physician.",
    explainLowEn: "Below typical range; discuss potential hypoglycemia episodes with your doctor.",
  },
  {
    key: "glucose_fasting",
    labelAr: "سكر الدم الصائم (FBS)",
    labelEn: "Fasting Blood Glucose",
    unit: "mg/dL",
    refMin: 70,
    refMax: 100,
    aliases: ["fbs", "fasting glucose", "glucose", "سكر صائم", "السكر الصائم"],
    explainNormalAr: "قراءة سكر صائم طبيعية ومطمئنة.",
    explainHighAr: "قراءة مرتفعة للصائم؛ يُفضّل تأكيدها بفحص التراكمي HbA1c ومراجعة الطبيب.",
    explainLowAr: "هبوط في سكر الدم؛ تناول وجبة خفيفة وراجع طبيبك إذا تكرر.",
    explainNormalEn: "Normal fasting blood sugar reading.",
    explainHighEn: "Elevated fasting glucose; correlate with HbA1c and clinical advice.",
    explainLowEn: "Low blood glucose; address promptly if symptomatic.",
  },
  {
    key: "vit_d",
    labelAr: "فيتامين د (Vitamin D3)",
    labelEn: "25-OH Vitamin D",
    unit: "ng/mL",
    refMin: 30,
    refMax: 100,
    aliases: ["vitamin d", "vit d", "25-oh", "فيتامين د", "فيتامين d"],
    explainNormalAr: "مخزون فيتامين د ممتاز ويدعم صحة العظام والمناعة.",
    explainHighAr: "مرتفع عن الحد المعتاد؛ تجنب الجرعات العالية الإضافية دون استشارة الطبيب.",
    explainLowAr: "نقص شائع في فيتامين د؛ قد يصف لك طبيبك جرعة تعويضية مناسبة.",
    explainNormalEn: "Optimal Vitamin D level for bone and immune health.",
    explainHighEn: "Above reference range; pause high-dose supplements and consult your doctor.",
    explainLowEn: "Vitamin D insufficiency/deficiency; discuss supplementation dosing with your doctor.",
  },
  {
    key: "hemoglobin",
    labelAr: "قوة الدم / الهيموغلوبين (Hb)",
    labelEn: "Hemoglobin (Hb)",
    unit: "g/dL",
    refMin: 12.0,
    refMax: 17.0,
    aliases: ["hemoglobin", "hgb", "hb", "الهيموغلوبين", "قوة الدم"],
    explainNormalAr: "مستوى الهيموغلوبين ضمن النطاق الطبيعي.",
    explainHighAr: "ارتفاع في لزوجة/قوة الدم؛ يُنصح بالإكثار من الماء ومراجعة الطبيب لتقييم السبب.",
    explainLowAr: "انخفاض يشير إلى فقر دم (أنيميا)؛ يُنصح بفحص مخزون الحديد ومراجعة الطبيب.",
    explainNormalEn: "Hemoglobin is within normal reference range.",
    explainHighEn: "Elevated hemoglobin; stay hydrated and consult your physician.",
    explainLowEn: "Low hemoglobin suggesting anemia; check iron studies with your doctor.",
  },
  {
    key: "ferritin",
    labelAr: "مخزون الحديد (Ferritin)",
    labelEn: "Serum Ferritin",
    unit: "ng/mL",
    refMin: 30,
    refMax: 300,
    aliases: ["ferritin", "مخزون الحديد", "فيريتين"],
    explainNormalAr: "مخزون الحديد في الجسم متوازن وجيد.",
    explainHighAr: "ارتفاع في الفيريتين؛ قد يرتبط بالتهابات عابرة أو زيادة الحديد ويُقيَّم سريرياً.",
    explainLowAr: "انخفاض مخزون الحديد (قد يسبب إرهاقاً وتساقط شعر)؛ استشر طبيبك للتعويض.",
    explainNormalEn: "Healthy iron storage level.",
    explainHighEn: "Elevated ferritin; correlate clinically with your doctor.",
    explainLowEn: "Low iron stores; consult your physician for iron replacement.",
  },
  {
    key: "ldl",
    labelAr: "الكوليسترول الضار (LDL)",
    labelEn: "LDL Cholesterol",
    unit: "mg/dL",
    refMin: 0,
    refMax: 130,
    aliases: ["ldl", "ldl-c", "الكوليسترول الضار"],
    explainNormalAr: "مستوى الكوليسترول الضار ضمن النطاق المقبول.",
    explainHighAr: "ارتفاع في الكوليسترول الضار؛ يُنصح بتقليل الدهون المشبعة ومراجعة طبيب القلبية/الباطنية.",
    explainLowAr: "قراءة منخفضة وممتازة لحماية الشرايين.",
    explainNormalEn: "LDL cholesterol is within target range.",
    explainHighEn: "Elevated LDL cholesterol; dietary optimization and medical review advised.",
    explainLowEn: "Low LDL level — favorable for cardiovascular protection.",
  },
  {
    key: "triglycerides",
    labelAr: "الدهون الثلاثية (Triglycerides)",
    labelEn: "Triglycerides",
    unit: "mg/dL",
    refMin: 0,
    refMax: 150,
    aliases: ["triglycerides", "tg", "الدهون الثلاثية"],
    explainNormalAr: "الدهون الثلاثية في المستوى الطبيعي.",
    explainHighAr: "ارتفاع في الدهون الثلاثية؛ تقليل السكريات والنشويات والمشي اليومي يساعد كثيراً بجانب رأي الطبيب.",
    explainLowAr: "ضمن النطاق الصحي الآمن.",
    explainNormalEn: "Triglycerides are within normal limits.",
    explainHighEn: "Elevated triglycerides; reduce refined carbs/sugars and consult your doctor.",
    explainLowEn: "Within safe lower range.",
  },
  {
    key: "tsh",
    labelAr: "هرمون الغدة الدرقية (TSH)",
    labelEn: "Thyroid Stimulating Hormone (TSH)",
    unit: "mIU/L",
    refMin: 0.4,
    refMax: 4.2,
    aliases: ["tsh", "الغدة الدرقية", "هرمون الغدة"],
    explainNormalAr: "نشاط الغدة الدرقية متوازن وطبيعي.",
    explainHighAr: "ارتفاع TSH قد يشير لكسل الغدة الدرقية؛ راجع طبيب الغدد الصم والباطنية.",
    explainLowAr: "انخفاض TSH قد يشير لفرط نشاط الغدة؛ يُنصح بمراجعة الطبيب المختص.",
    explainNormalEn: "Thyroid stimulating hormone is within normal balance.",
    explainHighEn: "Elevated TSH may indicate hypothyroidism; consult an endocrinologist/internist.",
    explainLowEn: "Low TSH may indicate hyperthyroidism; medical evaluation recommended.",
  },
  {
    key: "creatinine",
    labelAr: "وظائف الكلى (Creatinine)",
    labelEn: "Serum Creatinine",
    unit: "mg/dL",
    refMin: 0.6,
    refMax: 1.2,
    aliases: ["creatinine", "s.creatinine", "كرياتينين", "وظائف الكلى"],
    explainNormalAr: "قراءة الكرياتينين ضمن المعدل الطبيعي لوظائف الكلى.",
    explainHighAr: "ارتفاع يستوجب شرب كميات كافية من الماء ومراجعة طبيب الكلى/الباطنية وتجنب المسكنات NSAIDs.",
    explainLowAr: "قراءة منخفضة غالباً مرتبطة بالكتلة العضلية ولا تدعو للقلق.",
    explainNormalEn: "Serum creatinine is within normal renal reference range.",
    explainHighEn: "Elevated creatinine; avoid NSAIDs and consult a physician promptly.",
    explainLowEn: "Slightly low creatinine, usually benign.",
  },
  {
    key: "uric_acid",
    labelAr: "حامض اليوريك / النقرس (Uric Acid)",
    labelEn: "Serum Uric Acid",
    unit: "mg/dL",
    refMin: 3.4,
    refMax: 7.0,
    aliases: ["uric acid", "s.uric acid", "اليوريك", "املاح اليوريك", "النقرس"],
    explainNormalAr: "مستوى حامض اليوريك طبيعي.",
    explainHighAr: "ارتفاع في أملاح اليوريك؛ يُنصح بالإكثار من الماء وتقليل اللحوم الحمراء ومراجعة الطبيب.",
    explainLowAr: "قراءة منخفضة وطبيعية.",
    explainNormalEn: "Normal serum uric acid level.",
    explainHighEn: "Elevated uric acid; increase hydration and review diet/medications with your doctor.",
    explainLowEn: "Low-normal reading.",
  },
  {
    key: "bp_sys",
    labelAr: "ضغط الدم الانقباضي (العالي)",
    labelEn: "Systolic Blood Pressure",
    unit: "mmHg",
    refMin: 90,
    refMax: 129,
    aliases: ["systolic", "bp", "ضغط الدم"],
    explainNormalAr: "ضغط الدم الانقباضي ضمن المستوى المثالي.",
    explainHighAr: "قراءة مرتفعة للضغط؛ أعد القياس بعد راحة 10 دقائق وراجع طبيب القلبية/الباطنية عند تكرارها.",
    explainLowAr: "انخفاض في ضغط الدم؛ انتبه عند الوقوف المفاجئ واشرب سوائل كافية.",
    explainNormalEn: "Systolic blood pressure is within healthy range.",
    explainHighEn: "Elevated systolic BP; recheck at rest and share trend with your cardiologist.",
    explainLowEn: "Low systolic BP; monitor for dizziness and hydrate.",
  },
];

export function evaluateBiomarkerValue(spec: BiomarkerSpec, value: number): "low" | "normal" | "high" {
  if (value < spec.refMin) return "low";
  if (value > spec.refMax) return "high";
  return "normal";
}

/**
 * Smart parser that extracts multiple lab values from pasted lab report text
 * (e.g. "HbA1c: 7.4% \n Vitamin D = 18 ng/ml \n LDL 145").
 */
export function extractLabValuesFromText(rawText: string): Array<{
  spec: BiomarkerSpec;
  value: number;
  status: "low" | "normal" | "high";
}> {
  const results: Array<{ spec: BiomarkerSpec; value: number; status: "low" | "normal" | "high" }> = [];
  const lines = rawText.split(/[\n,;]+/).map((l) => l.trim()).filter(Boolean);

  for (const spec of LAB_BIOMARKERS) {
    for (const line of lines) {
      const lower = line.toLowerCase();
      const matchedAlias = spec.aliases.some((alias) => lower.includes(alias.toLowerCase()));
      if (!matchedAlias) continue;

      // Remove numbers that are clearly part of the biomarker name (like "D3", "A1c", "25-OH")
      const cleanedLine = lower
        .replace(/hba1c|a1c|d3|25-oh|b12/g, " ")
        .replace(/,/g, ".");
      const numMatch = cleanedLine.match(/(\d+(?:\.\d+)?)/);
      if (!numMatch) continue;
      const val = parseFloat(numMatch[1]);
      if (Number.isNaN(val) || val <= 0 || val > 5000) continue;

      results.push({
        spec,
        value: val,
        status: evaluateBiomarkerValue(spec, val),
      });
      break;
    }
  }

  return results;
}
