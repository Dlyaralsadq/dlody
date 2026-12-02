export interface SymptomOption {
  id: string;
  labelAr: string;
  labelEn: string;
  /** Keywords to match against Specialty.name / Specialty.nameAr in DB */
  primaryKeywords: string[];
  secondaryKeywords: string[];
  adviceAr: string;
  adviceEn: string;
  redFlag?: {
    questionAr: string;
    questionEn: string;
    warningAr: string;
    warningEn: string;
  };
}

export interface BodyRegionGroup {
  id: string;
  icon: string;
  labelAr: string;
  labelEn: string;
  symptoms: SymptomOption[];
}

export const SYMPTOM_COMPASS_REGIONS: BodyRegionGroup[] = [
  {
    id: "chest_heart",
    icon: "🫀",
    labelAr: "الصدر والقلب والتنفس",
    labelEn: "Chest, Heart & Breathing",
    symptoms: [
      {
        id: "chest_pressure_palpitation",
        labelAr: "ألم أو ثقل في الصدر / خفقان وتسارع النبض / ارتفاع الضغط",
        labelEn: "Chest pressure, palpitations, or high blood pressure",
        primaryKeywords: ["القلب", "cardio"],
        secondaryKeywords: ["الباطنية", "internal"],
        adviceAr: "فحص القلب وتخطيط ECG يساعدان في حسم السبب بدقة واطمئنان.",
        adviceEn: "A cardiology consultation with ECG accurately evaluates cardiac symptoms.",
        redFlag: {
          questionAr: "هل يمتد ألم الصدر إلى الذراع الأيسر أو الفك مع تعرّق بارد أو ضيق نفس شديد الآن؟",
          questionEn: "Does the chest pain radiate to the left arm/jaw with cold sweat or severe shortness of breath right now?",
          warningAr: "تنبيه طوارئ فوري: هذه علامات تستوجب التوجه إلى أقرب ردهة طوارئ قلبية فوراً وعدم انتظار موعد عيادة!",
          warningEn: "Emergency Warning: Please go to the nearest Emergency Department immediately rather than waiting for an outpatient visit.",
        },
      },
      {
        id: "cough_wheeze_dyspnea",
        labelAr: "سعال مستمر / ضيق نفس / حساسية صدر أو ربو",
        labelEn: "Persistent cough, wheezing, asthma, or shortness of breath",
        primaryKeywords: ["الصدر", "التنفسي", "pulmon", "chest"],
        secondaryKeywords: ["الباطنية", "internal"],
        adviceAr: "طبيب الأمراض الصدرية والتنفسية هو الأنسب لتقييم كفاءة الرئة والحساسية.",
        adviceEn: "A pulmonologist / chest specialist best evaluates airway and lung symptoms.",
      },
    ],
  },
  {
    id: "head_neuro",
    icon: "🧠",
    labelAr: "الرأس والأعصاب والعيون والأذن",
    labelEn: "Head, Nerves, Eyes & ENT",
    symptoms: [
      {
        id: "headache_numbness_dizziness",
        labelAr: "صداع متكرر أو شقيقة / خدر وتنميل الأطراف / دوخة عدم توازن",
        labelEn: "Migraine, limb numbness/tingling, or neurological dizziness",
        primaryKeywords: ["الأعصاب", "العصبية", "neuro"],
        secondaryKeywords: ["الباطنية", "internal"],
        adviceAr: "اختصاص الجملة العصبية يقيّم الصداع النصفي واعتلال الأعصاب بدقة.",
        adviceEn: "A neurologist specializes in migraines, neuropathy, and balance disorders.",
        redFlag: {
          questionAr: "هل حدث ثقل مفاجئ في اللسان أو ميلان في الوجه أو ضعف مفاجئ في أحد نصفي الجسم؟",
          questionEn: "Is there sudden slurred speech, facial droop, or sudden weakness on one side of the body?",
          warningAr: "تنبيه طوارئ عاجل: قد تكون علامات جلطة عصبية حادة — توجه للطوارئ فوراً لكسب الساعة الذهبية!",
          warningEn: "Urgent Stroke Warning: Seek emergency hospital care immediately.",
        },
      },
      {
        id: "ear_nose_throat",
        labelAr: "ألم أذن وطنين / جيوب أنفية / التهاب لوزتين أو بحة صوت",
        labelEn: "Ear pain/tinnitus, sinus congestion, sore throat, or vertigo",
        primaryKeywords: ["أنف", "أذن", "حنجرة", "ent", "otolaryng"],
        secondaryKeywords: ["العام", "الباطنية"],
        adviceAr: "طبيب الأنف والأذن والحنجرة (ENT) يفحص الأذن الوسطى والجيوب بالمنظار مباشرة.",
        adviceEn: "An ENT specialist examines ears, sinuses, and vocal cords directly.",
      },
      {
        id: "vision_eye",
        labelAr: "ضعف نظر / احمرار أو ألم بالعين / جفاف أو غشاوة",
        labelEn: "Blurred vision, eye redness/pain, or dryness",
        primaryKeywords: ["العيون", "ophthalm"],
        secondaryKeywords: ["الأعصاب", "neuro"],
        adviceAr: "طبيب طب وجراحة العيون يفحص الشبكية وضغط العين والقرنية.",
        adviceEn: "An ophthalmologist checks visual acuity, eye pressure, and retina health.",
      },
    ],
  },
  {
    id: "abdomen_endo",
    icon: "🩺",
    labelAr: "المعدة والقولون والسكري والغدد",
    labelEn: "Stomach, Gut, Diabetes & Hormones",
    symptoms: [
      {
        id: "stomach_colon_liver",
        labelAr: "حموضة وارتجاع / ألم معدة / انتفاخ قولون أو تغير الإخراج",
        labelEn: "Acid reflux, stomach pain, IBS/bloating, or liver/gallbladder issues",
        primaryKeywords: ["الهضمي", "الكبد", "gastro", "الباطنية", "internal"],
        secondaryKeywords: ["الجراحة العامة", "surgery"],
        adviceAr: "طبيب الجهاز الهضمي والكبد (أو الباطنية) يشخّص جرثومة المعدة والقولون والمرارة.",
        adviceEn: "Gastroenterology / Internal Medicine is ideal for reflux, H. pylori, and IBS.",
      },
      {
        id: "diabetes_thyroid_hormones",
        labelAr: "ارتفاع السكر / اضطراب الغدة الدرقية / إرهاق عام ونقص فيتامينات",
        labelEn: "Diabetes, thyroid imbalance, chronic fatigue, or vitamin deficiency",
        primaryKeywords: ["الغدد", "السكري", "endocrin", "الباطنية", "internal"],
        secondaryKeywords: ["التغذية", "nutrition"],
        adviceAr: "اختصاص الغدد الصم والسكري أو الباطنية يضبط السكر التراكمي والغدة الدرقية.",
        adviceEn: "Endocrinology / Internal Medicine manages diabetes, thyroid, and metabolic health.",
      },
    ],
  },
  {
    id: "bones_joints",
    icon: "🦴",
    labelAr: "العظام والمفاصل والفقرات",
    labelEn: "Bones, Spine & Joints",
    symptoms: [
      {
        id: "back_knee_fracture",
        labelAr: "ألم أسفل الظهر والانزلاق / ألم الركبة / إصابة رياضية أو كسر",
        labelEn: "Back/neck disc pain, knee pain, sports injury, or fracture",
        primaryKeywords: ["العظام", "الكسور", "المفاصل", "orthop"],
        secondaryKeywords: ["الجملة العصبية", "الطبيعي", "rehab"],
        adviceAr: "طبيب جراحة العظام والكسور والمفاصل هو التخصص المباشر للإصابات والفقرات والركبة.",
        adviceEn: "Orthopedics evaluates spine discs, knee cartilage, and bone/tendon injuries.",
      },
      {
        id: "morning_stiffness_autoimmune",
        labelAr: "تورم وتيبّس صباحي في مفاصل اليدين المتعددة / روماتيزم أو نقرس",
        labelEn: "Swollen stiff small joints in morning, rheumatoid, or gout",
        primaryKeywords: ["الروماتيزم", "rheumat"],
        secondaryKeywords: ["العظام", "orthop"],
        adviceAr: "طبيب المفاصل والروماتيزم والتأهيل الطبي متخصص في التهابات المفاصل المناعية والنقرس.",
        adviceEn: "A rheumatologist specializes in inflammatory arthritis, lupus, and gout.",
      },
    ],
  },
  {
    id: "women_kids_dental_skin",
    icon: "👨‍👩‍👧",
    labelAr: "النسائية والأطفال والجلدية والأسنان والمسالك",
    labelEn: "Women, Kids, Skin, Dental & Urology",
    symptoms: [
      {
        id: "obgyn",
        labelAr: "متابعة الحمل / اضطراب الدورة الشهرية / تكيس المبايض",
        labelEn: "Pregnancy care, menstrual irregularity, or PCOS",
        primaryKeywords: ["النسائية", "التوليد", "gynec", "obstet"],
        secondaryKeywords: ["الغدد", "endocrin"],
        adviceAr: "طبيبة النسائية والتوليد تتابع الحمل بالسونار وتنظّم الهرمونات النسائية.",
        adviceEn: "OB/GYN provides pregnancy ultrasound care and hormonal management.",
      },
      {
        id: "pediatrics",
        labelAr: "حرارة أو سعال أو تغذية ونمو طفل (أقل من 14 سنة)",
        labelEn: "Child fever, cough, growth, or newborn care (<14 yrs)",
        primaryKeywords: ["الأطفال", "الاطفال", "pediatr"],
        secondaryKeywords: ["أنف", "ent"],
        adviceAr: "طبيب اختصاص الأطفال وحديثي الولادة يحسب الجرعات بدقة حسب وزن الطفل.",
        adviceEn: "A pediatrician tailors diagnosis and weight-based dosing safely for children.",
      },
      {
        id: "skin_hair",
        labelAr: "طفح جلدي أو أكزيما / حب شباب / تساقط شعر",
        labelEn: "Skin rash, eczema, acne, or hair loss",
        primaryKeywords: ["الجلدية", "التجميل", "dermat"],
        secondaryKeywords: ["الغدد", "الباطنية"],
        adviceAr: "طبيب الأمراض الجلدية والليزر يشخّص التحسس الجلدي ومشاكل الشعر والأظافر.",
        adviceEn: "Dermatology diagnoses skin conditions, acne, allergies, and hair loss.",
      },
      {
        id: "dental",
        labelAr: "ألم أسنان / التهاب لثة / حشوات وتقويم وزراعة",
        labelEn: "Toothache, gum bleeding, root canal, or orthodontics",
        primaryKeywords: ["الأسنان", "الاسنان", "dent"],
        secondaryKeywords: ["الوجه والفكين", "maxillo"],
        adviceAr: "طبيب طب وجراحة الفم والأسنان يعالج العصب واللثة مباشرة.",
        adviceEn: "Dentistry treats tooth decay, root canals, gums, and alignment.",
      },
      {
        id: "urology_kidney",
        labelAr: "حرقة بول / مغص كلوي وحصى الكلى / البروستات",
        labelEn: "Urinary burning, kidney stone colic, or prostate symptoms",
        primaryKeywords: ["المسالك", "البولية", "الكلى", "urol", "nephro"],
        secondaryKeywords: ["الباطنية", "internal"],
        adviceAr: "طبيب جراحة المسالك البولية أو أمراض الكلى يقيّم الحصى والالتهابات البولية.",
        adviceEn: "Urology / Nephrology evaluates kidney stones, UTIs, and prostate health.",
      },
    ],
  },
];

export function matchSpecialtiesFromList<T extends { id: string; name: string; nameAr: string }>(
  specialties: T[],
  symptom: SymptomOption
): { primary: T | null; secondary: T | null } {
  const findByKeywords = (keywords: string[], excludeId?: string): T | null => {
    for (const kw of keywords) {
      const kwLower = kw.toLowerCase();
      const hit = specialties.find(
        (s) =>
          s.id !== excludeId &&
          (s.nameAr.toLowerCase().includes(kwLower) ||
            s.name.toLowerCase().includes(kwLower) ||
            s.id.toLowerCase().includes(kwLower))
      );
      if (hit) return hit;
    }
    return null;
  };

  const primary = findByKeywords(symptom.primaryKeywords);
  const secondary = findByKeywords(symptom.secondaryKeywords, primary?.id);
  return { primary, secondary };
}
