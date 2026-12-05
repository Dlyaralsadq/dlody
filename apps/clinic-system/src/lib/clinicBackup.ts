import { prisma } from "@/lib/prisma";
import { readPatientFile } from "@/lib/patientFileStore";

function esc(value: unknown): string {
  const text = value == null || value === "" ? "—" : String(value);
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function clinicDate(date: Date, withTime: boolean): string {
  return new Intl.DateTimeFormat("ar-IQ", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: withTime ? "numeric" : undefined,
    minute: withTime ? "2-digit" : undefined,
  }).format(date);
}

function genderLabel(value: string | null | undefined): string {
  if (value === "male") return "ذكر";
  if (value === "female") return "أنثى";
  return value && value !== "unknown" ? value : "—";
}

function row(label: string, value: unknown): string {
  return `<div class="row"><span>${label}</span><strong>${esc(value)}</strong></div>`;
}

const STYLES = `
  body { margin: 0; background: #f4f7fb; color: #102033; font-family: "Segoe UI", Tahoma, sans-serif; }
  main { max-width: 980px; margin: 0 auto; padding: 28px 18px 64px; }
  h1 { margin: 0 0 6px; font-size: 32px; }
  h2 { margin: 28px 0 12px; font-size: 22px; }
  h3 { margin: 0 0 10px; font-size: 18px; }
  p, li { line-height: 1.7; }
  .muted { color: #526277; }
  .card, .patient { background: #fff; border: 1px solid #d7e0ea; border-radius: 16px; padding: 16px 18px; margin: 12px 0; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px 16px; }
  .row { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; border-bottom: 1px solid #eef2f6; }
  .row span { color: #607086; }
  table { width: 100%; border-collapse: collapse; background: #fff; }
  th, td { text-align: right; padding: 8px 10px; border-bottom: 1px solid #e6edf4; vertical-align: top; }
  th { background: #e8f3fb; font-size: 13px; }
  img, iframe, embed { display: block; width: 100%; max-height: 720px; margin-top: 8px; background: #0e1724; object-fit: contain; }
  a.file { display: inline-block; margin-top: 8px; color: #0b63b6; font-weight: 700; }
  figure { margin: 14px 0; }
  figcaption { font-weight: 700; }
`;

export async function* clinicBackupHtml(doctorId: string): AsyncGenerator<string> {
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: {
      nameAr: true,
      name: true,
      phone: true,
      email: true,
      licenseNumber: true,
      clinicAddress: true,
      specialty: { select: { nameAr: true, name: true } },
    },
  });
  if (!doctor) return;

  const [patients, appointments, notes, diagnoses, documents] = await Promise.all([
    prisma.patient.findMany({ where: { doctorId }, orderBy: { nameAr: "asc" } }),
    prisma.appointment.findMany({ where: { doctorId }, orderBy: { date: "asc" } }),
    prisma.clinicalNote.findMany({ where: { doctorId }, orderBy: { createdAt: "asc" } }),
    prisma.patientDiagnosis.findMany({ where: { doctorId }, orderBy: { createdAt: "asc" } }),
    prisma.patientDocument.findMany({ where: { doctorId }, orderBy: { createdAt: "asc" } }),
  ]);

  const exportedAt = clinicDate(new Date(), true);
  const byPatient = <T extends { patientId: string }>(rows: T[]) => {
    const map = new Map<string, T[]>();
    for (const rowItem of rows) {
      const list = map.get(rowItem.patientId) ?? [];
      list.push(rowItem);
      map.set(rowItem.patientId, list);
    }
    return map;
  };
  const visits = byPatient(appointments);
  const noteMap = byPatient(notes);
  const diagnosisMap = byPatient(diagnoses);
  const documentMap = byPatient(documents);

  yield `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>نسخة عيادة ${esc(doctor.nameAr || doctor.name)}</title><style>${STYLES}</style></head><body><main>`;
  yield `<h1>نسخة عيادة طبيبي</h1><p class="muted">تاريخ النسخة: ${esc(exportedAt)}. هذه الصفحة نسخة مقروءة من مرضاك ومواعيدك وملفاتهم. احتفظ بها في مكان آمن.</p>`;
  yield `<section class="card"><h2>العيادة</h2><div class="grid">${row("الطبيب", doctor.nameAr || doctor.name)}${row("التخصص", doctor.specialty?.nameAr || doctor.specialty?.name)}${row("الهاتف", doctor.phone)}${row("البريد", doctor.email)}${row("الترخيص", doctor.licenseNumber)}${row("العنوان", doctor.clinicAddress)}</div></section>`;
  yield `<p>عدد المرضى: ${patients.length} — المواعيد: ${appointments.length} — الملفات: ${documents.length}</p>`;
  yield `<h2>المرضى</h2><table><thead><tr><th>المريض</th><th>الهاتف</th><th>الجنس</th><th>فصيلة الدم</th><th>المواعيد</th><th>الملفات</th></tr></thead><tbody>`;
  for (const patient of patients) {
    yield `<tr><td><a href="#p-${esc(patient.id)}">${esc(patient.nameAr || patient.name)}</a></td><td>${esc(patient.phone)}</td><td>${esc(genderLabel(patient.gender))}</td><td>${esc(patient.bloodType)}</td><td>${visits.get(patient.id)?.length ?? 0}</td><td>${documentMap.get(patient.id)?.length ?? 0}</td></tr>`;
  }
  if (patients.length === 0) yield `<tr><td colspan="6">لا يوجد مرضى في هذه النسخة.</td></tr>`;
  yield `</tbody></table>`;

  for (const patient of patients) {
    const dob = patient.dateOfBirth ? clinicDate(patient.dateOfBirth, false) : "—";
    yield `<section class="patient" id="p-${esc(patient.id)}"><h2>${esc(patient.nameAr || patient.name)}</h2><div class="grid">${row("رقم المريض", patient.patientNumber)}${row("الهاتف", patient.phone)}${row("الجنس", genderLabel(patient.gender))}${row("تاريخ الميلاد", dob)}${row("فصيلة الدم", patient.bloodType)}${row("الهوية", patient.nationalId)}${row("العنوان", patient.address)}${row("الحساسية", patient.allergies)}${row("التاريخ المرضي", patient.medicalHistory)}${row("طوارئ", [patient.emergencyContact, patient.emergencyPhone].filter(Boolean).join(" — ") || null)}</div>`;

    const patientVisits = visits.get(patient.id) ?? [];
    yield `<h3>المواعيد</h3>`;
    if (patientVisits.length === 0) {
      yield `<p class="muted">لا مواعيد.</p>`;
    } else {
      yield `<table><thead><tr><th>الوقت</th><th>السبب</th><th>التشخيص</th><th>الوصفة</th><th>ملاحظات</th></tr></thead><tbody>`;
      for (const visit of patientVisits) {
        yield `<tr><td>${esc(clinicDate(visit.date, true))}</td><td>${esc(visit.reason)}</td><td>${esc(visit.diagnosis)}</td><td>${esc(visit.prescription)}</td><td>${esc(visit.notes)}</td></tr>`;
      }
      yield `</tbody></table>`;
    }

    const patientNotes = noteMap.get(patient.id) ?? [];
    yield `<h3>الملاحظات</h3>`;
    if (patientNotes.length === 0) yield `<p class="muted">لا ملاحظات.</p>`;
    for (const note of patientNotes) {
      yield `<div class="card"><p class="muted">${esc(clinicDate(note.createdAt, true))}</p><p>${esc(note.body)}</p></div>`;
    }

    const patientDiagnoses = diagnosisMap.get(patient.id) ?? [];
    yield `<h3>التشخيصات</h3>`;
    if (patientDiagnoses.length === 0) yield `<p class="muted">لا تشخيصات.</p>`;
    for (const diagnosis of patientDiagnoses) {
      yield `<div class="card"><strong>${esc(diagnosis.title)}</strong><p class="muted">${esc(clinicDate(diagnosis.createdAt, true))}</p></div>`;
    }

    const patientFiles = documentMap.get(patient.id) ?? [];
    yield `<h3>الملفات والتحاليل</h3>`;
    if (patientFiles.length === 0) yield `<p class="muted">لا ملفات.</p>`;
    for (const document of patientFiles) {
      const bytes = await readPatientFile(document.storageKey);
      const caption = `${esc(document.title)} — ${esc(clinicDate(document.createdAt, true))}`;
      if (!bytes) {
        yield `<figure><figcaption>${caption}</figcaption><p class="muted">تعذر إرفاق هذا الملف في النسخة.</p></figure>`;
        continue;
      }
      const mime = document.mimeType || "application/octet-stream";
      const href = `data:${mime};base64,${bytes.toString("base64")}`;
      const download = esc(document.fileName || document.title);
      if (mime.startsWith("image/")) {
        yield `<figure><figcaption>${caption}</figcaption><img alt="${esc(document.title)}" src="${href}"><a class="file" download="${download}" href="${href}">حفظ الصورة</a></figure>`;
      } else if (mime === "application/pdf") {
        yield `<figure><figcaption>${caption}</figcaption><embed type="application/pdf" src="${href}"><a class="file" download="${download}" href="${href}">حفظ ملف PDF</a></figure>`;
      } else {
        yield `<figure><figcaption>${caption}</figcaption><a class="file" download="${download}" href="${href}">حفظ الملف</a></figure>`;
      }
    }
    yield `</section>`;
  }

  yield `</main></body></html>`;
}
