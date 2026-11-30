export interface HoldOption {
  value: string;
  labelAr: string;
  labelEn: string;
}

export interface SpecialtyConfig {
  hasHoldForTest: boolean;
  holdOptions: HoldOption[];
  holdSectionTitle?: { ar: string; en: string };
  secretaryCanManageQueue?: boolean;
  hasRecurringPatients?: boolean;
  recurringTreatmentTypes?: { value: string; labelAr: string; labelEn: string }[];
}

export const SPECIALTY_CONFIGS: Record<string, SpecialtyConfig> = {
  // 1. Cardiology — أمراض القلب
  cardiology: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "hypertension", labelAr: "متابعة ضغط الدم", labelEn: "Hypertension Follow-up" },
      { value: "heart_failure", labelAr: "متابعة ضعف عضلة القلب", labelEn: "Heart Failure Management" },
      { value: "arrhythmia", labelAr: "متابعة اضطراب النبض", labelEn: "Arrhythmia Follow-up" },
      { value: "post_stent", labelAr: "متابعة ما بعد القسطرة والشبكة", labelEn: "Post-PCI / Stent Follow-up" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص قلبي", en: "Send for Cardiac Test" },
    holdOptions: [
      { value: "ecg", labelAr: "تخطيط القلب الكهربائي (ECG)", labelEn: "ECG / EKG" },
      { value: "echo", labelAr: "إيكو القلب بالموجات الصوتية (Echo)", labelEn: "Echocardiogram" },
      { value: "stress_test", labelAr: "فحص الجهد القلبي (Treadmill)", labelEn: "Exercise Stress Test" },
      { value: "holter", labelAr: "تخطيط القلب 24 ساعة (Holter)", labelEn: "24h Holter Monitor" },
      { value: "abpm", labelAr: "مراقبة ضغط الدم 24 ساعة (ABPM)", labelEn: "24h Blood Pressure Monitor" },
      { value: "troponin_enzymes", labelAr: "إنزيمات القلب والتروبونين (Troponin)", labelEn: "Cardiac Enzymes & Troponin" },
      { value: "lipid_renal", labelAr: "دهون الدم ووظائف الكلى والأملاح", labelEn: "Lipid Profile & Renal Panel" },
      { value: "chest_xray", labelAr: "أشعة الصدر (Chest X-Ray)", labelEn: "Chest X-Ray" },
      { value: "ct_coronary", labelAr: "مفراس الشرايين التاجية (CT Angio)", labelEn: "CT Coronary Angiography" },
    ],
  },

  // 2. Neurology — أمراض الأعصاب
  neurology: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "epilepsy", labelAr: "متابعة الصرع", labelEn: "Epilepsy Management" },
      { value: "migraine", labelAr: "علاج الشقيقة", labelEn: "Migraine Treatment" },
      { value: "parkinson", labelAr: "متابعة باركنسون", labelEn: "Parkinson's Follow-up" },
      { value: "ms", labelAr: "متابعة التصلب المتعدد", labelEn: "MS Follow-up" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص عصبي", en: "Send for Neurological Test" },
    holdOptions: [
      { value: "mri_brain", labelAr: "رنين مغناطيسي للدماغ (Brain MRI)", labelEn: "Brain MRI" },
      { value: "mri_spine", labelAr: "رنين مغناطيسي للعمود الفقري (Spine MRI)", labelEn: "Spine MRI" },
      { value: "ct_brain", labelAr: "مفراس الدماغ (Brain CT)", labelEn: "Brain CT Scan" },
      { value: "eeg", labelAr: "تخطيط الدماغ الكهربائي (EEG)", labelEn: "EEG" },
      { value: "emg_ncs", labelAr: "تخطيط الأعصاب والعضلات (EMG / NCS)", labelEn: "EMG / Nerve Conduction" },
      { value: "carotid_doppler", labelAr: "دوبلر شرايين الرقبة السباتية", labelEn: "Carotid Doppler Ultrasound" },
      { value: "neuro_labs", labelAr: "فيتامين B12 وD والغدة وتحاليل الأعصاب", labelEn: "B12, Vit D, TSH & Neuro Labs" },
    ],
  },

  // 3. Neurosurgery — جراحة الأعصاب
  neurosurgery: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "post_spine_op", labelAr: "متابعة ما بعد جراحة الفقرات", labelEn: "Post-Spine Surgery Follow-up" },
      { value: "post_cranial_op", labelAr: "متابعة ما بعد جراحة الدماغ", labelEn: "Post-Cranial Surgery Follow-up" },
      { value: "disc_followup", labelAr: "متابعة الانزلاق الغضروفي", labelEn: "Disc Herniation Follow-up" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص جراحة الجملة العصبية", en: "Send for Neurosurgical Test" },
    holdOptions: [
      { value: "mri_spine", labelAr: "رنين مغناطيسي للفقرات العنقية / القطنية", labelEn: "Cervical / Lumbar Spine MRI" },
      { value: "mri_brain_contrast", labelAr: "رنين مغناطيسي للدماغ بالصبغة", labelEn: "Contrast Brain MRI" },
      { value: "ct_brain_skull", labelAr: "مفراس الدماغ والجمجمة (CT)", labelEn: "Brain & Skull CT" },
      { value: "dynamic_spine_xray", labelAr: "أشعة ديناميكية للعمود الفقري", labelEn: "Dynamic Spine X-Ray" },
      { value: "ct_mr_angio", labelAr: "تصوير شرايين الدماغ (CTA / MRA)", labelEn: "Brain CT / MR Angiography" },
      { value: "emg_ncs", labelAr: "تخطيط الأعصاب الطرفية (EMG / NCS)", labelEn: "EMG / Nerve Conduction" },
      { value: "preop_labs", labelAr: "تحاليل ما قبل العملية والتخثر", labelEn: "Pre-op Labs & Coagulation" },
    ],
  },

  // 4. Orthopedics — العظام والمفاصل
  orthopedics: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "physical_therapy", labelAr: "علاج طبيعي", labelEn: "Physical Therapy" },
      { value: "fracture_followup", labelAr: "متابعة كسر", labelEn: "Fracture Follow-up" },
      { value: "joint_injection", labelAr: "حقن مفاصل دورية", labelEn: "Joint Injections" },
      { value: "post_surgery", labelAr: "متابعة ما بعد عملية", labelEn: "Post-Surgery Follow-up" },
      { value: "scoliosis", labelAr: "علاج انحراف العمود الفقري", labelEn: "Scoliosis Treatment" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص عظام ومفاصل", en: "Send for Orthopedic Test" },
    holdOptions: [
      { value: "xray", labelAr: "أشعة سينية للعظام والمفاصل (X-Ray)", labelEn: "Bone & Joint X-Ray" },
      { value: "mri", labelAr: "رنين مغناطيسي للمفاصل / الفقرات (MRI)", labelEn: "Joint / Spine MRI" },
      { value: "ct", labelAr: "مفراس العظام والكسور (CT Scan)", labelEn: "Bone CT Scan" },
      { value: "msk_ultrasound", labelAr: "سونار العضلات والأوتار", labelEn: "Musculoskeletal Ultrasound" },
      { value: "dexa", labelAr: "قياس هشاشة وكثافة العظام (DEXA)", labelEn: "DEXA Bone Density Scan" },
      { value: "emg", labelAr: "تخطيط الأعصاب الطرفية (EMG)", labelEn: "EMG / Nerve Conduction" },
      { value: "ortho_labs", labelAr: "فيتامين D والكالسيوم واليوريك أسيد وESR/CRP", labelEn: "Vit D, Calcium, Uric Acid, ESR/CRP" },
    ],
  },

  // 5. Rheumatology — أمراض الروماتيزم
  rheumatology: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    holdSectionTitle: { ar: "إرسال لفحص روماتيزم ومناعة", en: "Send for Rheumatology Test" },
    holdOptions: [
      { value: "rheum_panel", labelAr: "تحاليل الروماتيزم والمناعة (RF, Anti-CCP, ANA, ESR, CRP)", labelEn: "RF, Anti-CCP, ANA, ESR & CRP" },
      { value: "uric_renal_liver", labelAr: "حمض اليوريك ووظائف الكلى والكبد", labelEn: "Uric Acid, Renal & Liver Panel" },
      { value: "joint_xray", labelAr: "أشعة سينية للمفاصل والحوض", labelEn: "Joint & Sacroiliac X-Ray" },
      { value: "joint_ultrasound", labelAr: "سونار ودوبلر المفاصل", labelEn: "Joint Doppler Ultrasound" },
      { value: "mri_joints", labelAr: "رنين مغناطيسي للمفاصل / المفصل العجزي الحرقفي", labelEn: "Joint / SIJ MRI" },
      { value: "dexa", labelAr: "قياس كثافة العظام (DEXA)", labelEn: "DEXA Scan" },
    ],
  },

  // 6. Physical Therapy — العلاج الطبيعي
  "physical-therapy": {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "rehab_sessions", labelAr: "جلسات تأهيل حركي", labelEn: "Rehabilitation Sessions" },
      { value: "spine_therapy", labelAr: "تأهيل العمود الفقري", labelEn: "Spine Therapy" },
      { value: "post_op_rehab", labelAr: "تأهيل ما بعد العمليات والكسور", labelEn: "Post-Op Rehabilitation" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص وتقييم تأهيلي", en: "Send for Rehab Diagnostic Test" },
    holdOptions: [
      { value: "spine_joint_xray", labelAr: "أشعة سينية للفقرات أو المفاصل (X-Ray)", labelEn: "Spine / Joint X-Ray" },
      { value: "mri", labelAr: "رنين مغناطيسي للعمود الفقري أو المفاصل (MRI)", labelEn: "Spine / Joint MRI" },
      { value: "msk_ultrasound", labelAr: "سونار العضلات والأوتار", labelEn: "Muscle & Tendon Ultrasound" },
      { value: "emg_ncs", labelAr: "تخطيط العضلات والأعصاب (EMG / NCS)", labelEn: "EMG / Nerve Conduction" },
      { value: "dexa", labelAr: "قياس كثافة العظام (DEXA)", labelEn: "DEXA Scan" },
      { value: "vitd_ca_ck", labelAr: "فيتامين D والكالسيوم وإنزيم العضلات (CK)", labelEn: "Vit D, Calcium & CK Labs" },
    ],
  },

  // 7. Sports Medicine — طب الرياضة
  "sports-medicine": {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    holdSectionTitle: { ar: "إرسال لفحص إصابات رياضية", en: "Send for Sports Medicine Test" },
    holdOptions: [
      { value: "mri_ligaments", labelAr: "رنين مغناطيسي للأربطة والغضاريف (MRI)", labelEn: "Ligament & Meniscus MRI" },
      { value: "dynamic_ultrasound", labelAr: "سونار العضلات والأوتار الحركي", labelEn: "Dynamic MSK Ultrasound" },
      { value: "trauma_xray", labelAr: "أشعة سينية للإصابة (X-Ray)", labelEn: "Sports Injury X-Ray" },
      { value: "sports_ecg_echo", labelAr: "تخطيط وإيكو القلب وفحص الجهد الرياضي", labelEn: "Sports ECG, Echo & Stress Test" },
      { value: "athlete_labs", labelAr: "تحاليل الرياضيين (CBC, Ferritin, Vit D, CK, أملاح)", labelEn: "Athlete Blood Panel & CK" },
    ],
  },

  // 8. Pain Management — علاج الألم
  "pain-management": {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    holdSectionTitle: { ar: "إرسال لفحص تشخيص الألم", en: "Send for Pain Diagnostic Test" },
    holdOptions: [
      { value: "spine_nerve_mri", labelAr: "رنين مغناطيسي للعمود الفقري وجذور الأعصاب", labelEn: "Spine & Nerve Root MRI" },
      { value: "xray", labelAr: "أشعة سينية للفقرات والمفاصل", labelEn: "Spine & Joint X-Ray" },
      { value: "emg_ncs", labelAr: "تخطيط الأعصاب والعضلات (EMG / NCS)", labelEn: "EMG / Nerve Conduction" },
      { value: "nerve_ultrasound", labelAr: "سونار تشخيصي للأعصاب والمفاصل", labelEn: "Diagnostic Nerve/Joint Ultrasound" },
      { value: "ct_scan", labelAr: "مفراس مقطعي (CT Scan)", labelEn: "CT Scan" },
      { value: "pre_injection_labs", labelAr: "تحاليل التخثر والالتهابات والسكر قبل الحقن التداخلي", labelEn: "Coagulation, ESR/CRP & Glucose" },
    ],
  },

  // 9. Ophthalmology — طب العيون
  ophthalmology: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "glaucoma", labelAr: "متابعة الجلوكوما (ضغط العين)", labelEn: "Glaucoma Management" },
      { value: "retina", labelAr: "متابعة الشبكية وحقن الشبكية", labelEn: "Retina Follow-up" },
      { value: "contacts", labelAr: "متابعة العدسات وتصحيح البصر", labelEn: "Refractive & Lens Follow-up" },
      { value: "children_vision", labelAr: "متابعة بصر وحَوَل الأطفال", labelEn: "Pediatric Vision Follow-up" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص بصري وعيني", en: "Send for Eye Test" },
    holdOptions: [
      { value: "refraction", labelAr: "فحص البصر والانكسار (Refraction)", labelEn: "Refraction & Visual Acuity" },
      { value: "iop", labelAr: "قياس ضغط العين (IOP / Tonometry)", labelEn: "IOP Measurement" },
      { value: "oct", labelAr: "تصوير مقطعي للشبكية والعصب البصري (OCT)", labelEn: "Retinal & Optic Nerve OCT" },
      { value: "pentacam", labelAr: "خريطة وتصوير القرنية (Pentacam / Topography)", labelEn: "Corneal Topography / Pentacam" },
      { value: "visual_field", labelAr: "فحص الساحة البصرية (Visual Field)", labelEn: "Visual Field Perimetry" },
      { value: "fundus_ffa", labelAr: "تصوير قاع العين والصبغة (Fundus / FFA)", labelEn: "Fundus Photo / Fluorescein Angio" },
      { value: "bscan_biometry", labelAr: "سونار العين وقياس العدسة (B-Scan / Biometry)", labelEn: "B-Scan Ultrasound & Biometry" },
    ],
  },

  // 10. Dentistry — طب الأسنان
  dentistry: {
    hasHoldForTest: true,
    secretaryCanManageQueue: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "orthodontics", labelAr: "جلسات تقويم الأسنان", labelEn: "Orthodontic Adjustment" },
      { value: "root_canal", labelAr: "جلسات حشوة الجذر", labelEn: "Root Canal Sessions" },
      { value: "implants", labelAr: "مراحل زراعة الأسنان", labelEn: "Dental Implant Stages" },
      { value: "prosthodontics", labelAr: "تركيبات وتيجان الأسنان", labelEn: "Crowns & Prosthodontics" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص وأشعة أسنان", en: "Send for Dental X-Ray / Test" },
    holdOptions: [
      { value: "opg", labelAr: "أشعة بانوراما للفكين والأسنان (OPG)", labelEn: "Panoramic X-Ray (OPG)" },
      { value: "cbct", labelAr: "أشعة ثلاثية الأبعاد للزراعة والجذور (CBCT)", labelEn: "3D Dental CBCT Scan" },
      { value: "periapical", labelAr: "أشعة ذروية للسن (Periapical X-Ray)", labelEn: "Periapical X-Ray" },
      { value: "bitewing", labelAr: "أشعة إطباقية جانبية (Bitewing)", labelEn: "Bitewing X-Ray" },
      { value: "cephalometric", labelAr: "أشعة سيفالومترك للتقويم (Cephalometric)", labelEn: "Cephalometric X-Ray" },
      { value: "dental_labs", labelAr: "تحاليل السكر والتخثر والفيروسات قبل القلع/الزراعة", labelEn: "CBC, HbA1c, PT/INR & Viral Screen" },
    ],
  },

  // 11. ENT — الأنف والأذن والحنجرة
  ent: {
    hasHoldForTest: true,
    holdSectionTitle: { ar: "إرسال لفحص أنف وأذن وحنجرة", en: "Send for ENT Test" },
    holdOptions: [
      { value: "audiogram", labelAr: "تخطيط السمع (Pure Tone Audiogram)", labelEn: "Pure Tone Audiogram" },
      { value: "tympanometry", labelAr: "قياس ضغط طبلة الأذن والأذن الوسطى (Tympanometry)", labelEn: "Tympanometry" },
      { value: "ct_sinuses", labelAr: "مفراس الجيوب الأنفية وعظم الصدغ (CT)", labelEn: "Sinus & Temporal Bone CT" },
      { value: "nasoendoscopy", labelAr: "ناظور الأنف والبلعوم والحنجرة", labelEn: "Nasal & Laryngeal Endoscopy" },
      { value: "adenoid_xray", labelAr: "أشعة الرقبة والناميات اللحمية (Adenoid X-Ray)", labelEn: "Neck & Adenoid X-Ray" },
      { value: "vestibular", labelAr: "فحص التوازن والدهليز (VNG)", labelEn: "Vestibular / Balance Test" },
      { value: "ent_swab_allergy", labelAr: "مسحة الحلق / الأذن وتحاليل الحساسية", labelEn: "Ear/Throat Swab & IgE" },
    ],
  },

  // 12. Pulmonology — أمراض الصدر والجهاز التنفسي
  pulmonology: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "asthma", labelAr: "متابعة الربو القصبي", labelEn: "Asthma Follow-up" },
      { value: "copd", labelAr: "متابعة الانسداد الرئوي المزمن", labelEn: "COPD Management" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص صدري وتنفسي", en: "Send for Pulmonary Test" },
    holdOptions: [
      { value: "spirometry", labelAr: "فحص وظائف الرئة والتنفس (Spirometry)", labelEn: "Spirometry / PFT" },
      { value: "chest_xray", labelAr: "أشعة الصدر (Chest X-Ray)", labelEn: "Chest X-Ray" },
      { value: "hrct_chest", labelAr: "مفراس الصدر عالي الدقة (HRCT Chest)", labelEn: "Chest HRCT Scan" },
      { value: "abg_oximetry", labelAr: "قياس الأكسجين وغازات الدم الشريانية (ABG)", labelEn: "Pulse Oximetry & ABG" },
      { value: "sputum", labelAr: "فحص وزراعة القشع والسل (Sputum Culture & AFB)", labelEn: "Sputum Culture & AFB" },
      { value: "sleep_study", labelAr: "دراسة النوم وانقطاع النفس (Sleep Study)", labelEn: "Polysomnography / Sleep Study" },
      { value: "pulm_labs", labelAr: "تحاليل الصدر والحساسية وD-Dimer وCRP", labelEn: "CBC, CRP, D-Dimer & Total IgE" },
    ],
  },

  // 13. Gastroenterology — الجهاز الهضمي والكبد
  gastroenterology: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    holdSectionTitle: { ar: "إرسال لفحص الجهاز الهضمي", en: "Send for GI Test" },
    holdOptions: [
      { value: "abd_ultrasound", labelAr: "سونار البطن والحوض (Abdominal Ultrasound)", labelEn: "Abdominal Ultrasound" },
      { value: "h_pylori", labelAr: "فحص جرثومة المعدة بالنفخ أو الخروج (H. Pylori)", labelEn: "H. Pylori Breath / Stool Test" },
      { value: "upper_endoscopy", labelAr: "ناظور المريء والمعدة والاثني عشر (OGD)", labelEn: "Upper GI Endoscopy" },
      { value: "colonoscopy", labelAr: "ناظور القولون (Colonoscopy)", labelEn: "Colonoscopy" },
      { value: "gi_liver_pancreas", labelAr: "وظائف الكبد والبنكرياس والصفراء (LFT, Amylase, Lipase)", labelEn: "Liver & Pancreatic Enzymes" },
      { value: "stool_calprotectin", labelAr: "فحص الخروج والدم الخفي والكالبروتكتين", labelEn: "Stool Analysis, Occult Blood & Calprotectin" },
      { value: "ct_abdomen", labelAr: "مفراس البطن والحوض بالصبغة (CT Abdomen)", labelEn: "Contrast Abdominal CT" },
    ],
  },

  // 14. Hepatology — أمراض الكبد
  hepatology: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    holdSectionTitle: { ar: "إرسال لفحص الكبد والقنوات الصفراوية", en: "Send for Hepatology Test" },
    holdOptions: [
      { value: "fibroscan", labelAr: "فحص تليّف ودهون الكبد (FibroScan)", labelEn: "FibroScan Liver Elastography" },
      { value: "liver_doppler", labelAr: "سونار ودوبلر الكبد والوريد البابي", labelEn: "Liver & Portal Vein Doppler Ultrasound" },
      { value: "lft_coag", labelAr: "وظائف الكبد الكاملة والألبومين والتخثر (LFT, Albumin, INR)", labelEn: "Full LFT, Albumin & PT/INR" },
      { value: "viral_hepatitis", labelAr: "فحوصات التهاب الكبد الفيروسي والحمل الفيروسي (HBV / HCV PCR)", labelEn: "HBV / HCV Serology & Viral Load PCR" },
      { value: "triphasic_ct_mrcp", labelAr: "مفراس الكبد ثلاثي الأطوار أو رنين القنوات (MRCP)", labelEn: "Triphasic Liver CT / MRCP" },
      { value: "afp_autoimmune", labelAr: "دلالات أورام الكبد والمناعة الكبدية (AFP, ANA, ASMA)", labelEn: "AFP & Autoimmune Liver Panel" },
    ],
  },

  // 15. Urology — المسالك البولية
  urology: {
    hasHoldForTest: true,
    holdSectionTitle: { ar: "إرسال لفحص المسالك البولية", en: "Send for Urology Test" },
    holdOptions: [
      { value: "kub_ultrasound", labelAr: "سونار الكلى والمثانة والبروستات مع المتبقي (KUB + PVR)", labelEn: "Kidney, Bladder & Prostate Ultrasound" },
      { value: "urine_culture", labelAr: "تحليل وزراعة الإدرار العام (Urinalysis & C&S)", labelEn: "Urinalysis & Urine Culture" },
      { value: "ct_kub", labelAr: "مفراس المسالك البولية والحصى (CT KUB / Urogram)", labelEn: "CT KUB / CT Urogram" },
      { value: "renal_uric", labelAr: "وظائف الكلى وحمض اليوريك (Urea, Creatinine, Uric Acid)", labelEn: "Renal Function & Uric Acid" },
      { value: "psa", labelAr: "مستضد البروستات الكلي والحر (Total & Free PSA)", labelEn: "Total & Free PSA" },
      { value: "uroflowmetry", labelAr: "قياس سرعة وتدفق الإدرار (Uroflowmetry)", labelEn: "Uroflowmetry" },
      { value: "semen_scrotal", labelAr: "تحليل السائل المنوي ودوبلر الخصيتين", labelEn: "Semen Analysis & Scrotal Doppler" },
    ],
  },

  // 16. Nephrology — أمراض الكلى
  nephrology: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "ckd", labelAr: "متابعة القصور الكلوي المزمن", labelEn: "CKD Follow-up" },
      { value: "dialysis", labelAr: "متابعة الغسيل الكلوي", labelEn: "Dialysis Follow-up" },
      { value: "transplant", labelAr: "متابعة زراعة الكلى", labelEn: "Kidney Transplant Follow-up" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص الكلى والأملاح", en: "Send for Nephrology Test" },
    holdOptions: [
      { value: "rft_electrolytes", labelAr: "وظائف الكلى والأملاح الشاملة (Urea, Cr, eGFR, Na, K, Ca, PO4)", labelEn: "Full Renal & Electrolyte Panel" },
      { value: "urine_acr", labelAr: "تحليل الإدرار ونسبة الزلال بالبول (ACR)", labelEn: "Urinalysis & Albumin/Creatinine Ratio" },
      { value: "urine_24h", labelAr: "تجميع إدرار 24 ساعة للبروتين والكرياتينين", labelEn: "24h Urine Protein & Clearance" },
      { value: "renal_doppler", labelAr: "سونار ودوبلر الكليتين والشرايين الكلوية", labelEn: "Renal Ultrasound & Artery Doppler" },
      { value: "vbg_pth", labelAr: "غازات الدم والبيكربونات وهرمون الجار درقية (VBG, iPTH, Vit D)", labelEn: "Venous Blood Gas, iPTH & Vit D" },
      { value: "anemia_autoimmune", labelAr: "صورة دم ومخزون الحديد والمناعة الكلوية (CBC, Ferritin, ANA, C3/C4)", labelEn: "CBC, Iron Study & Autoimmune Renal Panel" },
    ],
  },

  // 17. Obstetrics & Gynecology — النسائية والتوليد
  obstetrics: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "antenatal", labelAr: "متابعة الحمل الدورية", labelEn: "Antenatal Pregnancy Care" },
      { value: "high_risk_pregnancy", labelAr: "متابعة الحمل الحرج", labelEn: "High-Risk Pregnancy" },
      { value: "pcos_hormones", labelAr: "متابعة تكيس المبايض والهرمونات", labelEn: "PCOS & Hormone Follow-up" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص نسائية وتوليد", en: "Send for OB/GYN Test" },
    holdOptions: [
      { value: "ob_pelvic_us", labelAr: "سونار الحمل / سونار الرحم والمبايض", labelEn: "Obstetric / Pelvic Ultrasound" },
      { value: "fetal_doppler_4d", labelAr: "سونار تفصيلي رباعي الأبعاد ودوبلر الجنين", labelEn: "4D Anomaly Scan & Fetal Doppler" },
      { value: "ctg", labelAr: "تخطيط نبض الجنين والطلق (CTG)", labelEn: "Cardiotocography (CTG / NST)" },
      { value: "beta_hcg", labelAr: "فحص الحمل الرقمي بالدم (Beta-hCG)", labelEn: "Quantitative Beta-hCG" },
      { value: "female_hormones", labelAr: "تحاليل الهرمونات النسائية والغدة (FSH, LH, Prolactin, AMH, TSH)", labelEn: "Female Hormone Panel & TSH" },
      { value: "antenatal_labs", labelAr: "تحاليل الحمل وفصيلة الدم وسكر الحمل والإدرار (CBC, ABO/Rh, OGTT, Urine)", labelEn: "Antenatal Blood & Urine Panel" },
      { value: "pap_hvs", labelAr: "مسحة عنق الرحم وزراعة الإفرازات (Pap Smear & HVS)", labelEn: "Pap Smear & High Vaginal Swab" },
    ],
  },

  // 18. Reproductive Medicine — طب الخصوبة وأطفال الأنابيب
  "reproductive-med": {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "ivf_cycle", labelAr: "برنامج أطفال الأنابيب والحقن المجهري (IVF/ICSI)", labelEn: "IVF / ICSI Cycle" },
      { value: "ovulation_induction", labelAr: "متابعة تنشيط المبايض والتبويض", labelEn: "Ovulation Induction" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص خصوبة وإنجاب", en: "Send for Fertility Test" },
    holdOptions: [
      { value: "folliculometry", labelAr: "سونار متابعة التبويض وبطانة الرحم", labelEn: "Folliculometry Ultrasound" },
      { value: "fertility_hormones", labelAr: "مخزون المبيض والهرمونات (AMH, FSH, LH, E2, Prolactin, TSH)", labelEn: "AMH & Reproductive Hormone Panel" },
      { value: "semen_dna", labelAr: "تحليل السائل المنوي المتقدم وتكسر المادة الوراثية", labelEn: "Advanced Semen Analysis & DNA Fragmentation" },
      { value: "hsg", labelAr: "أشعة الصبغة للرحم والأنابيب (HSG)", labelEn: "Hysterosalpingography (HSG)" },
      { value: "scrotal_us", labelAr: "سونار ودوبلر الخصيتين للزوج", labelEn: "Scrotal Doppler Ultrasound" },
      { value: "beta_hcg_prog", labelAr: "فحص الحمل الرقمي والبروجسترون والفحوصات الفيروسية", labelEn: "Beta-hCG, Progesterone & Viral Screen" },
    ],
  },

  // 19. Pediatrics — طب الأطفال
  pediatrics: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "growth_nutrition", labelAr: "متابعة النمو والتغذية", labelEn: "Growth & Nutrition Follow-up" },
      { value: "pediatric_asthma", labelAr: "متابعة حساسية الصدر عند الأطفال", labelEn: "Pediatric Asthma Follow-up" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص أطفال", en: "Send for Pediatric Test" },
    holdOptions: [
      { value: "cbc_crp", labelAr: "صورة دم كاملة ودلالات الالتهاب (CBC, CRP, ESR)", labelEn: "CBC, CRP & ESR" },
      { value: "urine_stool", labelAr: "تحليل الإدرار والخروج العام للطفل", labelEn: "Pediatric Urine & Stool Analysis" },
      { value: "bilirubin", labelAr: "قياس نسبة الصفار الكلي والمباشر (Bilirubin)", labelEn: "Total & Direct Bilirubin" },
      { value: "ped_xray", labelAr: "أشعة الصدر أو البطن للطفل (X-Ray)", labelEn: "Pediatric Chest / Abdominal X-Ray" },
      { value: "ped_ultrasound", labelAr: "سونار البطن أو مفصل الورك للرضّع", labelEn: "Pediatric Abdominal / Hip Ultrasound" },
      { value: "vitd_iron_tsh", labelAr: "فيتامين D والكالسيوم ومخزون الحديد والغدة", labelEn: "Vit D, Calcium, Ferritin & TSH" },
      { value: "throat_viral", labelAr: "مسحة البلعوم وفحص الفيروسات والحساسية", labelEn: "Throat Swab & Viral/Allergy Panel" },
    ],
  },

  // 20. Neonatology — طب حديثي الولادة
  neonatology: {
    hasHoldForTest: true,
    holdSectionTitle: { ar: "إرسال لفحص حديثي الولادة", en: "Send for Neonatal Test" },
    holdOptions: [
      { value: "tsb_abo_coombs", labelAr: "الصفار الكلي والمباشر وفصيلة الدم وكومبس (TSB, ABO/Rh, Coombs)", labelEn: "Bilirubin, Blood Group & Coombs" },
      { value: "sepsis_screen", labelAr: "فحص الإنتان وصورة الدم وCRP وزراعة الدم", labelEn: "Neonatal Sepsis Screen & Blood Culture" },
      { value: "glucose_ca_gas", labelAr: "سكر الدم والكالسيوم والأملاح وغازات الدم", labelEn: "Glucose, Calcium, Electrolytes & Blood Gas" },
      { value: "newborn_screen", labelAr: "الغربلة الولادية والغدة الدرقية (Neonatal TSH & Metabolic)", labelEn: "Newborn Metabolic & Thyroid Screen" },
      { value: "cranial_hip_us", labelAr: "سونار الدماغ عبر اليافوخ أو البطن والورك", labelEn: "Cranial / Abdominal / Hip Ultrasound" },
      { value: "neo_echo_cxr", labelAr: "إيكو قلب حديث الولادة وأشعة الصدر", labelEn: "Neonatal Echocardiogram & Chest X-Ray" },
    ],
  },

  // 21. Internal Medicine — الباطنية
  "internal-medicine": {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "diabetes_htn", labelAr: "متابعة السكري وضغط الدم", labelEn: "Diabetes & Hypertension Follow-up" },
      { value: "chronic_care", labelAr: "متابعة الأمراض المزمنة", labelEn: "Chronic Disease Management" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص باطني", en: "Send for Internal Medicine Test" },
    holdOptions: [
      { value: "cbc_esr_crp", labelAr: "صورة دم كاملة والالتهابات (CBC, ESR, CRP)", labelEn: "CBC, ESR & CRP" },
      { value: "sugar_lipids", labelAr: "السكر التراكمي والصائم والدهون (FBS, HbA1c, Lipids)", labelEn: "Glucose, HbA1c & Lipid Profile" },
      { value: "rft_lft_uric", labelAr: "وظائف الكلى والكبد والأملاح واليوريك أسيد", labelEn: "Renal, Liver, Electrolytes & Uric Acid" },
      { value: "thyroid_vitamins", labelAr: "الغدة الدرقية والفيتامينات والحديد (TSH, Vit D, B12, Ferritin)", labelEn: "Thyroid, Vit D, B12 & Ferritin" },
      { value: "ecg_cxr", labelAr: "تخطيط القلب الكهربائي وأشعة الصدر (ECG & CXR)", labelEn: "ECG & Chest X-Ray" },
      { value: "abd_pelvic_us", labelAr: "سونار البطن والحوض (Ultrasound)", labelEn: "Abdominal & Pelvic Ultrasound" },
      { value: "urine_stool_hp", labelAr: "تحليل الإدرار والخروج وجرثومة المعدة", labelEn: "Urine, Stool & H. Pylori" },
    ],
  },

  // 22. General Medicine — الطب العام
  "general-medicine": {
    hasHoldForTest: true,
    holdSectionTitle: { ar: "إرسال لفحص طبي", en: "Send for Medical Test" },
    holdOptions: [
      { value: "cbc_crp", labelAr: "صورة دم كاملة ودلالات الالتهاب (CBC, ESR, CRP)", labelEn: "CBC, ESR & CRP" },
      { value: "metabolic_panel", labelAr: "السكر والدهون ووظائف الكلى والكبد", labelEn: "Glucose, Lipids, Renal & Liver Panel" },
      { value: "urine_stool", labelAr: "تحليل الإدرار والخروج العام", labelEn: "Urinalysis & Stool Analysis" },
      { value: "vitamins_thyroid", labelAr: "فيتامين D وB12 ومخزون الحديد والغدة", labelEn: "Vit D, B12, Ferritin & TSH" },
      { value: "xray_ultrasound", labelAr: "أشعة سينية أو سونار البطن والحوض", labelEn: "X-Ray / Abdominal Ultrasound" },
      { value: "ecg", labelAr: "تخطيط القلب الكهربائي (ECG)", labelEn: "ECG / EKG" },
    ],
  },

  // 23. Family Medicine — طب الأسرة
  "family-medicine": {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    holdSectionTitle: { ar: "إرسال لفحص طب الأسرة", en: "Send for Family Medicine Test" },
    holdOptions: [
      { value: "checkup_panel", labelAr: "تحاليل الفحص الشامل الدوري (CBC, FBS, HbA1c, Lipids, RFT, LFT)", labelEn: "Comprehensive Checkup Blood Panel" },
      { value: "thyroid_vitamins", labelAr: "الغدة الدرقية والفيتامينات ومخزون الحديد", labelEn: "TSH, Vit D, B12 & Ferritin" },
      { value: "urine_stool_hp", labelAr: "تحليل الإدرار والخروج وجرثومة المعدة", labelEn: "Urine, Stool & H. Pylori" },
      { value: "ecg_cxr", labelAr: "تخطيط القلب وأشعة الصدر (ECG & Chest X-Ray)", labelEn: "ECG & Chest X-Ray" },
      { value: "ultrasound", labelAr: "سونار البطن والحوض أو الثدي", labelEn: "Abdominal / Breast Ultrasound" },
      { value: "screening", labelAr: "فحوصات الكشف المبكر الوقائي (PSA / الماموغرام / DEXA)", labelEn: "Preventive Screening (PSA / Mammo / DEXA)" },
    ],
  },

  // 24. Geriatrics — طب المسنين
  geriatrics: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    holdSectionTitle: { ar: "إرسال لفحص طب المسنين", en: "Send for Geriatric Test" },
    holdOptions: [
      { value: "senior_panel", labelAr: "تحاليل شاملة للكلى والكبد والأملاح والسكر والدم", labelEn: "CBC, RFT, LFT, Electrolytes & HbA1c" },
      { value: "memory_vitamins", labelAr: "فيتامين B12 وD والغدة الدرقية والحديد", labelEn: "B12, Vit D, TSH & Ferritin" },
      { value: "ecg_echo", labelAr: "تخطيط القلب وإيكو القلب (ECG & Echo)", labelEn: "ECG & Echocardiogram" },
      { value: "dexa", labelAr: "قياس هشاشة وكثافة العظام (DEXA)", labelEn: "DEXA Bone Density Scan" },
      { value: "brain_ct_mri", labelAr: "مفراس أو رنين الدماغ لتقييم الذاكرة والتوازن", labelEn: "Brain CT / MRI" },
      { value: "urine_cxr", labelAr: "تحليل وزراعة الإدرار وأشعة الصدر", labelEn: "Urinalysis/Culture & Chest X-Ray" },
    ],
  },

  // 25. Endocrinology — الغدد الصماء والسكري
  endocrinology: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "diabetes", labelAr: "متابعة السكري", labelEn: "Diabetes Management" },
      { value: "thyroid", labelAr: "متابعة الغدة الدرقية", labelEn: "Thyroid Management" },
      { value: "obesity", labelAr: "برنامج إدارة الوزن", labelEn: "Weight Management" },
      { value: "hormones", labelAr: "علاج الهرمونات", labelEn: "Hormone Therapy" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص غدد صماء وسكري", en: "Send for Endocrine & Diabetes Test" },
    holdOptions: [
      { value: "glucose_hba1c", labelAr: "السكر الصائم والتراكمي ومقاومة الإنسولين (FBS, HbA1c, HOMA-IR)", labelEn: "FBS, HbA1c & Insulin Resistance" },
      { value: "thyroid_panel", labelAr: "هرمونات وأجسام الغدة الدرقية (TSH, Free T4, Free T3, Anti-TPO)", labelEn: "Full Thyroid Panel & Antibodies" },
      { value: "thyroid_us", labelAr: "سونار الغدة الدرقية والرقبة", labelEn: "Thyroid & Neck Ultrasound" },
      { value: "hormone_panel", labelAr: "الهرمونات الشاملة (Prolactin, Cortisol, Testosterone, FSH/LH)", labelEn: "Pituitary & Adrenal Hormone Panel" },
      { value: "ca_pth_dexa", labelAr: "الكالسيوم وفيتامين D وPTH وهشاشة العظام (DEXA)", labelEn: "Calcium, Vit D, PTH & DEXA" },
      { value: "lipids_acr", labelAr: "دهون الدم ووظائف الكلى وزلال البول للسكري", labelEn: "Lipid Profile, RFT & Microalbuminuria" },
    ],
  },

  // 26. Dermatology — الأمراض الجلدية
  dermatology: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "acne_isotretinoin", labelAr: "متابعة كورس علاج حب الشباب", labelEn: "Acne / Isotretinoin Course" },
      { value: "hair_loss", labelAr: "جلسات علاج تساقط الشعر (PRP / الميزوثيرابي)", labelEn: "Hair Loss / PRP Sessions" },
      { value: "psoriasis_eczema", labelAr: "متابعة الصدفية والإكزيما", labelEn: "Psoriasis & Eczema Follow-up" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص جلدي ومخبري", en: "Send for Dermatology Test" },
    holdOptions: [
      { value: "dermoscopy", labelAr: "فحص الديرموسكوب للتصبغات والشامات", labelEn: "Dermoscopy" },
      { value: "koh_culture", labelAr: "مسحة وقشطة جلدية للفطريات والبكتيريا (KOH & Culture)", labelEn: "Fungal KOH Scraping & Skin Culture" },
      { value: "skin_biopsy", labelAr: "خزعة جلدية للفحص النسيجي (Skin Biopsy)", labelEn: "Skin Biopsy & Histopathology" },
      { value: "hair_acne_labs", labelAr: "تحاليل تساقط الشعر وحب الشباب (CBC, Ferritin, Zinc, Vit D, TSH, هرمونات)", labelEn: "Hair & Acne Panel (Ferritin, Zinc, Vit D, TSH)" },
      { value: "isotretinoin_labs", labelAr: "إنزيمات الكبد والدهون قبل/أثناء الروأكيوتان", labelEn: "Liver & Lipid Panel (Isotretinoin)" },
      { value: "allergy_ige", labelAr: "اختبار الحساسية الجلدية وIgE", labelEn: "Patch / Prick Allergy Test & IgE" },
    ],
  },

  // 27. Plastic Surgery — الجراحة التجميلية
  "plastic-surgery": {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    holdSectionTitle: { ar: "إرسال لفحص الجراحة التجميلية", en: "Send for Plastic Surgery Test" },
    holdOptions: [
      { value: "preop_labs", labelAr: "تحاليل ما قبل العملية والتخثر والفيروسات (CBC, PT/INR, Viral)", labelEn: "Pre-Op Blood, Coagulation & Viral Panel" },
      { value: "nasal_ct", labelAr: "مفراس الأنف والوتيرة والجيوب قبل تجميل الأنف", labelEn: "Nasal & Sinus CT Scan" },
      { value: "soft_tissue_us", labelAr: "سونار جدار البطن أو الثدي والأنسجة الرخوة", labelEn: "Abdominal Wall / Breast Ultrasound" },
      { value: "ecg_cxr", labelAr: "تخطيط القلب وأشعة الصدر للياقة التخدير", labelEn: "Pre-Anesthesia ECG & Chest X-Ray" },
      { value: "clinical_photo", labelAr: "تصوير طبي رقمي وتخطيط قبل الإجراء", labelEn: "Clinical Pre-Procedure Imaging" },
    ],
  },

  // 28. General Surgery — الجراحة العامة
  surgery: {
    hasHoldForTest: true,
    holdSectionTitle: { ar: "إرسال لفحص جراحي", en: "Send for Surgical Diagnostic Test" },
    holdOptions: [
      { value: "abd_hernia_us", labelAr: "سونار البطن والمرارة والزائدة والفتق", labelEn: "Abdominal, Gallbladder & Hernia Ultrasound" },
      { value: "breast_thyroid_us", labelAr: "سونار الثدي أو الغدة الدرقية والأنسجة الرخوة", labelEn: "Breast / Thyroid / Soft Tissue Ultrasound" },
      { value: "ct_abdomen", labelAr: "مفراس البطن والحوض بالصبغة (Contrast CT)", labelEn: "Contrast Abdominal & Pelvic CT" },
      { value: "preop_panel", labelAr: "تحاليل ما قبل العملية وفصيلة الدم والتخثر والفيروسات", labelEn: "Pre-Op Labs, ABO, Coagulation & Viral Screen" },
      { value: "fnac_biopsy", labelAr: "خزعة بالإبرة الدقيقة أو القاطعة (FNAC / Tru-Cut)", labelEn: "FNAC / Core Needle Biopsy" },
      { value: "cxr_ecg", labelAr: "أشعة الصدر وتخطيط القلب قبل الجراحة", labelEn: "Pre-Op Chest X-Ray & ECG" },
    ],
  },

  // 29. Vascular Surgery — جراحة الأوعية الدموية
  "vascular-surgery": {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    holdSectionTitle: { ar: "إرسال لفحص الأوعية الدموية", en: "Send for Vascular Test" },
    holdOptions: [
      { value: "limb_doppler", labelAr: "دوبلر ملون لشرايين وأوردة الأطراف", labelEn: "Arterial & Venous Limb Duplex Doppler" },
      { value: "carotid_aorta_doppler", labelAr: "دوبلر الشرايين السباتية أو الشريان الأبهر", labelEn: "Carotid / Aortic Duplex Ultrasound" },
      { value: "abi", labelAr: "قياس مؤشر الضغط الكاحلي العضدي (ABI)", labelEn: "Ankle-Brachial Index (ABI)" },
      { value: "ct_angiography", labelAr: "مفراس ملون للشرايين بالصبغة (CT Angiography)", labelEn: "CT Angiography (CTA)" },
      { value: "vascular_labs", labelAr: "تحاليل التخثر والخثرة والسكر والدهون والكلى (D-Dimer, INR, HbA1c, RFT)", labelEn: "D-Dimer, Coagulation, Lipids, HbA1c & RFT" },
    ],
  },

  // 30. Cardiothoracic Surgery — جراحة القلب والصدر
  cardiothoracic: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    holdSectionTitle: { ar: "إرسال لفحص جراحة القلب والصدر", en: "Send for Cardiothoracic Test" },
    holdOptions: [
      { value: "echo_ecg", labelAr: "إيكو القلب وتخطيط القلب الكهربائي (Echo & ECG)", labelEn: "Echocardiogram & ECG" },
      { value: "coronary_ct_cath", labelAr: "قسطرة تشخيصية أو مفراس الشرايين التاجية والأبهر", labelEn: "Coronary Angiography / CT Aortogram" },
      { value: "chest_ct", labelAr: "مفراس الصدر والرئتين والمنصف (Chest CT)", labelEn: "Contrast Chest CT" },
      { value: "cxr_spirometry", labelAr: "أشعة الصدر وفحص وظائف الرئة (CXR & Spirometry)", labelEn: "Chest X-Ray & Spirometry" },
      { value: "carotid_vein_doppler", labelAr: "دوبلر شرايين الرقبة وأوردة الساقين قبل الجراحة", labelEn: "Pre-Op Carotid & Saphenous Doppler" },
      { value: "preop_cardiac_labs", labelAr: "تحاليل ما قبل العملية وفصيلة الدم والتخثر والفيروسات", labelEn: "Pre-Op Labs, Crossmatch & Coagulation" },
    ],
  },

  // 31. Hematology — أمراض الدم
  hematology: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    holdSectionTitle: { ar: "إرسال لفحص أمراض الدم", en: "Send for Hematology Test" },
    holdOptions: [
      { value: "cbc_smear_retics", labelAr: "صورة دم كاملة وفلم دم محيطي والـ Reticulocytes", labelEn: "CBC, Blood Film & Reticulocytes" },
      { value: "iron_b12_hemolysis", labelAr: "مخزون الحديد وB12 والفولات وفحوصات الانحلال (LDH, Coombs)", labelEn: "Iron Study, B12, Folate, LDH & Coombs" },
      { value: "hb_electrophoresis", labelAr: "ترحيل خضاب الدم للثلاسيميا والمنجلية (Hb Electrophoresis)", labelEn: "Hemoglobin Electrophoresis / HPLC" },
      { value: "coagulation_thrombophilia", labelAr: "فحوصات النزف والتخثر والتجلط الوراثي (PT, PTT, INR, D-Dimer)", labelEn: "Coagulation & Thrombophilia Profile" },
      { value: "bone_marrow", labelAr: "بزل وخزعة نخاع العظم والتدفق الخلوي", labelEn: "Bone Marrow Aspirate/Biopsy & Flow Cytometry" },
      { value: "spleen_ln_us", labelAr: "سونار الطحال والعقد اللمفاوية", labelEn: "Spleen & Lymph Node Ultrasound" },
    ],
  },

  // 32. Oncology — أمراض الأورام
  oncology: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "chemotherapy", labelAr: "جلسات العلاج الكيمياوي", labelEn: "Chemotherapy Cycles" },
      { value: "immunotherapy", labelAr: "جلسات العلاج المناعي / الموجه", labelEn: "Immunotherapy / Targeted Therapy" },
      { value: "onco_surveillance", labelAr: "متابعة دورية للأورام", labelEn: "Oncology Surveillance" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص أورام", en: "Send for Oncology Test" },
    holdOptions: [
      { value: "tumor_markers", labelAr: "دلالات الأورام بالدم (CEA, CA 15-3, CA-125, CA 19-9, PSA, AFP)", labelEn: "Tumor Markers Panel" },
      { value: "staging_ct", labelAr: "مفراس الصدر والبطن والحوض بالصبغة (Staging CT)", labelEn: "Contrast CT Chest / Abdomen / Pelvis" },
      { value: "pet_ct", labelAr: "المسح الذري البوزيتروني (PET-CT Scan)", labelEn: "PET-CT Scan" },
      { value: "mri", labelAr: "رنين مغناطيسي موضعي بالصبغة (MRI)", labelEn: "Contrast MRI Scan" },
      { value: "biopsy_ihc", labelAr: "خزعة نسيجية وفحص مناعي جزيئي (Biopsy & IHC)", labelEn: "Biopsy, Histopathology & IHC" },
      { value: "pre_chemo_labs", labelAr: "تحاليل الدم والكبد والكلى وإيكو القلب قبل الجرعة", labelEn: "Pre-Chemo CBC, LFT, RFT & Echo" },
    ],
  },

  // 33. Infectious Disease — الأمراض المعدية
  "infectious-disease": {
    hasHoldForTest: true,
    holdSectionTitle: { ar: "إرسال لفحص الأمراض المعدية", en: "Send for Infectious Disease Test" },
    holdOptions: [
      { value: "cbc_crp_pct", labelAr: "صورة دم كاملة وCRP وESR والـ Procalcitonin", labelEn: "CBC, CRP, ESR & Procalcitonin" },
      { value: "cultures", labelAr: "زراعة الدم والإدرار والقشع والحساسية للمضادات", labelEn: "Blood, Urine & Sputum Cultures + C&S" },
      { value: "brucella_typhoid", labelAr: "فحوصات الحمى المالطية والتيفوئيد والحميات", labelEn: "Brucella Titers & Febrile Serology" },
      { value: "viral_pcr", labelAr: "فحوصات الفيروسات الكبدية والمناعية وPCR", labelEn: "Viral Serology & PCR Panel" },
      { value: "tb_workup", labelAr: "فحص التدرن والسل وأشعة الصدر (Quantiferon / AFB & CXR)", labelEn: "TB Workup (Quantiferon / AFB) & Chest X-Ray" },
      { value: "abd_us_lft", labelAr: "سونار البطن ووظائف الكبد والكلى", labelEn: "Abdominal Ultrasound, LFT & RFT" },
    ],
  },

  // 34. Allergy & Immunology — الحساسية والمناعة
  allergy: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "immunotherapy_shots", labelAr: "جلسات أمصال المناعة والحساسية", labelEn: "Allergen Immunotherapy" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص حساسية ومناعة", en: "Send for Allergy & Immunology Test" },
    holdOptions: [
      { value: "skin_prick", labelAr: "اختبار وخز الجلد لمسببات الحساسية (Skin Prick Test)", labelEn: "Skin Prick Allergy Test" },
      { value: "specific_ige", labelAr: "تحاليل الحساسية الغذائية والتنفسية (Total & Specific IgE)", labelEn: "Total & Specific IgE Panel" },
      { value: "spirometry", labelAr: "فحص وظائف الرئة والتنفس (Spirometry)", labelEn: "Spirometry" },
      { value: "immunoglobulins", labelAr: "صورة الدم والإيزينوفيل والغلوبولينات المناعية (IgG, IgA, IgM)", labelEn: "CBC + Eosinophils & Immunoglobulins" },
      { value: "autoimmune_complement", labelAr: "تحاليل المناعة الذاتية والمتممة (ANA, C3, C4)", labelEn: "ANA & Complement C3/C4" },
      { value: "sinus_cxr", labelAr: "مفراس الجيوب الأنفية أو أشعة الصدر", labelEn: "Sinus CT / Chest X-Ray" },
    ],
  },

  // 35. Psychiatry — الطب النفسي
  psychiatry: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "psychotherapy", labelAr: "جلسات العلاج النفسي والسلوكي", labelEn: "Psychotherapy / CBT Sessions" },
      { value: "medication_followup", labelAr: "متابعة العلاج الدوائي النفسي", labelEn: "Psychiatric Medication Follow-up" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص وتقييم نفسي ومخبري", en: "Send for Psychiatric / Medical Workup" },
    holdOptions: [
      { value: "organic_screen", labelAr: "تحاليل الغدة والفيتامينات لاستبعاد الأسباب العضوية (TSH, B12, Vit D, Ferritin)", labelEn: "TSH, Vit B12, Vit D, Folate & Ferritin" },
      { value: "baseline_metabolic", labelAr: "صورة دم ووظائف الكبد والكلى والسكر والدهون لمتابعة العلاج", labelEn: "Baseline CBC, LFT, RFT, Glucose & Lipids" },
      { value: "drug_level_tox", labelAr: "مستوى الدواء بالدم أو تحري المواد (Lithium / Valproate / Toxicology)", labelEn: "Mood Stabilizer Level / Toxicology Screen" },
      { value: "ecg_qtc", labelAr: "تخطيط القلب الكهربائي لمتابعة فترة QTc", labelEn: "Baseline ECG (QTc)" },
      { value: "eeg_brain_mri", labelAr: "تخطيط الدماغ أو رنين الدماغ عند الحاجة (EEG / Brain MRI)", labelEn: "EEG / Brain MRI" },
      { value: "psych_scales", labelAr: "الاختبارات والمقاييس النفسية والمعرفية السريرية", labelEn: "Clinical Psychological & Cognitive Assessment" },
    ],
  },

  // 36. Nutrition & Dietetics — التغذية والحمية
  nutrition: {
    hasHoldForTest: true,
    hasRecurringPatients: true,
    recurringTreatmentTypes: [
      { value: "weight_loss", labelAr: "برنامج إنقاص الوزن الأسبوعي/الشهري", labelEn: "Weight Loss Program" },
      { value: "therapeutic_diet", labelAr: "حمية علاجية (سكري / كلى / قولون)", labelEn: "Therapeutic Diet Follow-up" },
    ],
    holdSectionTitle: { ar: "إرسال لفحص تغذية ومكونات الجسم", en: "Send for Nutrition & Body Test" },
    holdOptions: [
      { value: "inbody", labelAr: "فحص مكونات الجسم والدهون والكتلة العضلية (InBody)", labelEn: "InBody / Body Composition Analysis" },
      { value: "insulin_sugar", labelAr: "السكر التراكمي ومقاومة الإنسولين (FBS, HbA1c, HOMA-IR)", labelEn: "FBS, HbA1c & Insulin Resistance (HOMA-IR)" },
      { value: "lipids_liver_uric", labelAr: "الدهون الثلاثية والكوليسترول وإنزيمات الكبد واليوريك أسيد", labelEn: "Lipid Profile, LFT & Uric Acid" },
      { value: "vitamins_minerals_tsh", labelAr: "فيتامين D وB12 ومخزون الحديد والزنك والغدة الدرقية", labelEn: "Vit D, B12, Ferritin, Zinc & TSH" },
      { value: "fatty_liver_us", labelAr: "سونار البطن لتقييم دهون الكبد", labelEn: "Abdominal Ultrasound (Fatty Liver)" },
      { value: "celiac_intolerance", labelAr: "فحص حساسية الحنطة وعدم تحمل الأغذية", labelEn: "Celiac Panel & Food Intolerance" },
    ],
  },

  // 37. Anesthesiology — التخدير والإنعاش
  anesthesiology: {
    hasHoldForTest: true,
    holdSectionTitle: { ar: "إرسال لفحص اللياقة قبل التخدير", en: "Send for Pre-Anesthesia Workup" },
    holdOptions: [
      { value: "cbc_coag_abo", labelAr: "صورة دم كاملة وفصيلة الدم والتخثر (CBC, ABO, PT/PTT/INR)", labelEn: "CBC, Blood Group & Coagulation" },
      { value: "rft_lft_electrolytes", labelAr: "وظائف الكلى والكبد والسكر والأملاح", labelEn: "RFT, LFT, Glucose & Electrolytes" },
      { value: "ecg_echo", labelAr: "تخطيط القلب وإيكو القلب واستشارة القلبية", labelEn: "Pre-Op ECG & Echocardiogram" },
      { value: "cxr_spirometry", labelAr: "أشعة الصدر وفحص وظائف الرئة (CXR & Spirometry)", labelEn: "Chest X-Ray & Spirometry" },
      { value: "viral_abg", labelAr: "الفحوصات الفيروسية وغازات الدم الشريانية", labelEn: "Viral Screen & Arterial Blood Gas" },
    ],
  },

  // 38. Emergency Medicine — طب الطوارئ
  emergency: {
    hasHoldForTest: true,
    holdSectionTitle: { ar: "إرسال لفحص طارئ وعاجل", en: "Send for Urgent Emergency Test" },
    holdOptions: [
      { value: "stat_ecg_troponin", labelAr: "تخطيط القلب وإنزيم التروبونين العاجل (STAT ECG & Troponin)", labelEn: "STAT ECG & Cardiac Troponin" },
      { value: "stat_labs", labelAr: "تحاليل طوارئ عاجلة (CBC, Glucose, RFT, أملاح, CRP, D-Dimer)", labelEn: "STAT Emergency Blood Panel" },
      { value: "trauma_cxr", labelAr: "أشعة سينية عاجلة للصدر أو الإصابات والكسور", labelEn: "Urgent Chest / Trauma X-Ray" },
      { value: "fast_ultrasound", labelAr: "سونار الطوارئ السريع للبطن والحوض (FAST Ultrasound)", labelEn: "FAST / Emergency Ultrasound" },
      { value: "urgent_ct", labelAr: "مفراس عاجل للدماغ أو الصدر أو البطن (Urgent CT)", labelEn: "Urgent Brain / Chest / Abdomen CT" },
      { value: "stat_urine_bhcg", labelAr: "تحليل الإدرار العاجل وفحص الحمل وفصيلة الدم", labelEn: "STAT Urinalysis, Beta-hCG & Blood Group" },
    ],
  },

  // 39. Radiology — الأشعة والتصوير الطبي
  radiology: {
    hasHoldForTest: true,
    holdSectionTitle: { ar: "إرسال لفحص / تحضير تصويري", en: "Send for Imaging / Contrast Prep" },
    holdOptions: [
      { value: "creatinine_egfr", labelAr: "فحص وظائف الكلى قبل إعطاء الصبغة (Creatinine & eGFR)", labelEn: "Pre-Contrast Serum Creatinine & eGFR" },
      { value: "xray", labelAr: "أشعة سينية تكميلية (X-Ray)", labelEn: "Complementary X-Ray" },
      { value: "ultrasound_doppler", labelAr: "سونار ودوبلر ملون (Ultrasound & Doppler)", labelEn: "Ultrasound & Color Doppler" },
      { value: "ct_scan", labelAr: "مفراس مقطعي حلزوني (CT Scan)", labelEn: "CT Scan" },
      { value: "mri_scan", labelAr: "رنين مغناطيسي (MRI Scan)", labelEn: "MRI Scan" },
      { value: "coag_pre_biopsy", labelAr: "فحص التخثر والصفائح قبل الخزعة أو التداخل الشعاعي", labelEn: "PT/INR & Platelets Pre-Intervention" },
    ],
  },

  // Fallback for any custom specialty added in the future
  default: {
    hasHoldForTest: true,
    holdSectionTitle: { ar: "إرسال لفحص طبي", en: "Send for Medical Test" },
    holdOptions: [
      { value: "cbc_metabolic", labelAr: "تحاليل دم شاملة (CBC, السكر, الكلى, الكبد, CRP)", labelEn: "Comprehensive Blood Panel (CBC, Sugar, RFT, LFT)" },
      { value: "xray", labelAr: "أشعة سينية (X-Ray)", labelEn: "X-Ray" },
      { value: "ultrasound", labelAr: "سونار وموجات فوق صوتية (Ultrasound)", labelEn: "Ultrasound" },
      { value: "ct_mri", labelAr: "مفراس مقطعي أو رنين مغناطيسي (CT / MRI)", labelEn: "CT / MRI Scan" },
      { value: "ecg", labelAr: "تخطيط القلب الكهربائي (ECG)", labelEn: "ECG / EKG" },
      { value: "urine_stool", labelAr: "تحليل الإدرار والخروج العام", labelEn: "Urine & Stool Analysis" },
    ],
  },
};

// Ordered from most specific phrases to broader ones so e.g. "جراحة الأعصاب"
// resolves to "neurosurgery" before "أعصاب" ("neurology").
const SPECIALTY_ALIASES: Array<[string, string]> = [
  ["neurosurgery", "neurosurgery"],
  ["جراحة الأعصاب", "neurosurgery"],
  ["جملة عصبية", "neurosurgery"],

  ["cardiothoracic", "cardiothoracic"],
  ["جراحة القلب والصدر", "cardiothoracic"],

  ["vascular surgery", "vascular-surgery"],
  ["vascular-surgery", "vascular-surgery"],
  ["جراحة الأوعية الدموية", "vascular-surgery"],
  ["أوعية دموية", "vascular-surgery"],

  ["plastic surgery", "plastic-surgery"],
  ["plastic-surgery", "plastic-surgery"],
  ["الجراحة التجميلية", "plastic-surgery"],
  ["تجميل", "plastic-surgery"],

  ["general surgery", "surgery"],
  ["الجراحة العامة", "surgery"],

  ["reproductive medicine", "reproductive-med"],
  ["reproductive-med", "reproductive-med"],
  ["طب الخصوبة وأطفال الأنابيب", "reproductive-med"],
  ["أطفال الأنابيب", "reproductive-med"],
  ["خصوبة", "reproductive-med"],

  ["obstetrics", "obstetrics"],
  ["gynecology", "obstetrics"],
  ["النسائية والتوليد", "obstetrics"],
  ["نسائية", "obstetrics"],

  ["neonatology", "neonatology"],
  ["طب حديثي الولادة", "neonatology"],
  ["حديثي الولادة", "neonatology"],

  ["pediatrics", "pediatrics"],
  ["طب الأطفال", "pediatrics"],
  ["أطفال", "pediatrics"],

  ["physical therapy", "physical-therapy"],
  ["physical-therapy", "physical-therapy"],
  ["العلاج الطبيعي", "physical-therapy"],

  ["sports medicine", "sports-medicine"],
  ["sports-medicine", "sports-medicine"],
  ["طب الرياضة", "sports-medicine"],

  ["pain management", "pain-management"],
  ["pain-management", "pain-management"],
  ["علاج الألم", "pain-management"],

  ["internal medicine", "internal-medicine"],
  ["internal-medicine", "internal-medicine"],
  ["الباطنية", "internal-medicine"],
  ["باطنية", "internal-medicine"],

  ["family medicine", "family-medicine"],
  ["family-medicine", "family-medicine"],
  ["طب الأسرة", "family-medicine"],

  ["general medicine", "general-medicine"],
  ["general-medicine", "general-medicine"],
  ["الطب العام", "general-medicine"],

  ["geriatrics", "geriatrics"],
  ["طب المسنين", "geriatrics"],

  ["emergency medicine", "emergency"],
  ["emergency", "emergency"],
  ["طب الطوارئ", "emergency"],
  ["طوارئ", "emergency"],

  ["anesthesiology", "anesthesiology"],
  ["التخدير والإنعاش", "anesthesiology"],
  ["تخدير", "anesthesiology"],

  ["infectious disease", "infectious-disease"],
  ["infectious-disease", "infectious-disease"],
  ["الأمراض المعدية", "infectious-disease"],
  ["معدية", "infectious-disease"],

  ["allergy", "allergy"],
  ["immunology", "allergy"],
  ["الحساسية والمناعة", "allergy"],
  ["حساسية", "allergy"],

  ["hepatology", "hepatology"],
  ["أمراض الكبد", "hepatology"],

  ["gastroenterology", "gastroenterology"],
  ["الجهاز الهضمي", "gastroenterology"],
  ["هضمي", "gastroenterology"],

  ["nephrology", "nephrology"],
  ["أمراض الكلى", "nephrology"],

  ["urology", "urology"],
  ["المسالك البولية", "urology"],
  ["مسالك", "urology"],

  ["hematology", "hematology"],
  ["أمراض الدم", "hematology"],

  ["oncology", "oncology"],
  ["أمراض الأورام", "oncology"],
  ["أورام", "oncology"],

  ["endocrinology", "endocrinology"],
  ["الغدد الصماء والسكري", "endocrinology"],
  ["غدد صماء", "endocrinology"],
  ["سكري", "endocrinology"],

  ["pulmonology", "pulmonology"],
  ["أمراض الصدر والجهاز التنفسي", "pulmonology"],
  ["صدرية", "pulmonology"],

  ["rheumatology", "rheumatology"],
  ["أمراض الروماتيزم", "rheumatology"],
  ["روماتيزم", "rheumatology"],

  ["orthopedics", "orthopedics"],
  ["العظام والمفاصل", "orthopedics"],
  ["عظام", "orthopedics"],

  ["cardiology", "cardiology"],
  ["أمراض القلب", "cardiology"],
  ["قلبية", "cardiology"],

  ["neurology", "neurology"],
  ["أمراض الأعصاب", "neurology"],
  ["أعصاب", "neurology"],

  ["ophthalmology", "ophthalmology"],
  ["طب العيون", "ophthalmology"],
  ["عيون", "ophthalmology"],

  ["dentistry", "dentistry"],
  ["طب الأسنان", "dentistry"],
  ["أسنان", "dentistry"],

  ["ent", "ent"],
  ["الأنف والأذن والحنجرة", "ent"],
  ["أنف وأذن وحنجرة", "ent"],

  ["dermatology", "dermatology"],
  ["الأمراض الجلدية", "dermatology"],
  ["جلدية", "dermatology"],

  ["psychiatry", "psychiatry"],
  ["الطب النفسي", "psychiatry"],
  ["نفسي", "psychiatry"],

  ["nutrition", "nutrition"],
  ["التغذية والحمية", "nutrition"],
  ["تغذية", "nutrition"],

  ["radiology", "radiology"],
  ["الأشعة والتصوير الطبي", "radiology"],
  ["أشعة", "radiology"],
];

export type SpecialtyLookupInput =
  | string
  | {
      id?: string | null;
      name?: string | null;
      nameAr?: string | null;
      config?: string | null;
    };

export function getSpecialtyConfig(
  specialtyOrName: SpecialtyLookupInput,
  customConfigJson?: string | null
): SpecialtyConfig {
  const rawConfig =
    typeof specialtyOrName === "object" && specialtyOrName !== null
      ? customConfigJson ?? specialtyOrName.config
      : customConfigJson;

  let base: SpecialtyConfig | undefined;

  if (typeof specialtyOrName === "object" && specialtyOrName !== null) {
    const idKey = specialtyOrName.id?.trim().toLowerCase();
    if (idKey && SPECIALTY_CONFIGS[idKey]) {
      base = SPECIALTY_CONFIGS[idKey];
    } else {
      const candidates = [specialtyOrName.name, specialtyOrName.nameAr]
        .filter((s): s is string => Boolean(s?.trim()))
        .map((s) => s.trim().toLowerCase());

      for (const candidate of candidates) {
        if (SPECIALTY_CONFIGS[candidate]) {
          base = SPECIALTY_CONFIGS[candidate];
          break;
        }
        for (const [alias, configKey] of SPECIALTY_ALIASES) {
          if (candidate.includes(alias.toLowerCase())) {
            base = SPECIALTY_CONFIGS[configKey];
            break;
          }
        }
        if (base) break;
      }
    }
  } else if (typeof specialtyOrName === "string" && specialtyOrName.trim()) {
    const lower = specialtyOrName.trim().toLowerCase();
    if (SPECIALTY_CONFIGS[lower]) {
      base = SPECIALTY_CONFIGS[lower];
    } else {
      for (const [alias, configKey] of SPECIALTY_ALIASES) {
        if (lower.includes(alias.toLowerCase())) {
          base = SPECIALTY_CONFIGS[configKey];
          break;
        }
      }
    }
  }

  const resolved = base ?? SPECIALTY_CONFIGS.default;

  if (rawConfig) {
    try {
      const parsed = JSON.parse(rawConfig) as Partial<SpecialtyConfig>;
      return {
        ...resolved,
        ...parsed,
        // Always ensure every specialty can send patients for tests with specialty options
        hasHoldForTest: true,
        holdOptions:
          Array.isArray(parsed.holdOptions) && parsed.holdOptions.length > 0
            ? parsed.holdOptions
            : resolved.holdOptions,
      };
    } catch {
      /* ignore invalid JSON */
    }
  }

  return resolved;
}
