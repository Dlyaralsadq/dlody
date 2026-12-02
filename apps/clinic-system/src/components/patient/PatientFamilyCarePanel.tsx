"use client";

import { useState } from "react";
import { Users, UserPlus, Trash2, Droplets, CreditCard, ShieldAlert } from "lucide-react";
import Button from "@/components/ui/Button";
import { addFamilyMember, deleteFamilyMember } from "@/app/actions/smartPatientSuite";

interface FamilyMemberItem {
  id: string;
  name: string;
  relation: string;
  gender: string | null;
  dateOfBirth: Date | string | null;
  bloodType: string | null;
  nationalId: string | null;
  phone: string | null;
  allergies: string | null;
  chronicConditions?: string | null;
}

const RELATIONS = [
  { value: "father", ar: "الأب", en: "Father" },
  { value: "mother", ar: "الأم", en: "Mother" },
  { value: "son", ar: "الابن", en: "Son" },
  { value: "daughter", ar: "الابنة", en: "Daughter" },
  { value: "spouse", ar: "الزوج / الزوجة", en: "Spouse" },
  { value: "sibling", ar: "أخ / أخت", en: "Sibling" },
];

export default function PatientFamilyCarePanel({
  locale,
  userId,
  initialMembers,
}: {
  locale: string;
  userId: string;
  initialMembers: FamilyMemberItem[];
}) {
  const ar = locale === "ar";
  const [members, setMembers] = useState<FamilyMemberItem[]>(initialMembers);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [relation, setRelation] = useState("son");
  const [gender, setGender] = useState("male");
  const [dob, setDob] = useState("");
  const [bloodType, setBloodType] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [phone, setPhone] = useState("");
  const [allergies, setAllergies] = useState("");

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    const res: any = await addFamilyMember(userId, {
      name,
      relation,
      gender,
      dateOfBirth: dob || undefined,
      bloodType: bloodType || undefined,
      nationalId: nationalId || undefined,
      phone: phone || undefined,
      allergies: allergies || undefined,
    });
    setSaving(false);
    if (res.success && res.member) {
      setMembers((prev) => [...prev, res.member]);
      setName("");
      setNationalId("");
      setAllergies("");
      setAdding(false);
    }
  }

  async function handleRemove(id: string) {
    const res = await deleteFamilyMember(userId, id);
    if (res.success) {
      setMembers((prev) => prev.filter((m) => m.id !== id));
    }
  }

  const relationLabel = (r: string) => {
    const found = RELATIONS.find((x) => x.value === r);
    return found ? (ar ? found.ar : found.en) : r;
  };

  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl p-4 flex items-center justify-between gap-3"
        style={{ border: "1px solid var(--border)", background: "var(--bg-card-raised)" }}
      >
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-sky-500/15 flex items-center justify-center text-sky-400">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-black" style={{ color: "var(--text-1)" }}>
              {ar ? "محفظة العائلة الصحية (الأبناء وكبار السن)" : "Family Health Wallet"}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--text-3)" }}>
              {ar
                ? "احفظ بيانات أفراد عائلتك للحجز السريع لهم بضغطة واحدة دون إعادة كتابة الهوية والبيانات."
                : "Save family profiles for 1-tap appointment booking."}
            </p>
          </div>
        </div>
        <Button size="sm" onClick={() => setAdding((v) => !v)}>
          <UserPlus className="h-3.5 w-3.5" />
          {ar ? "إضافة فرد" : "Add"}
        </Button>
      </div>

      {adding && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl p-4 space-y-3"
          style={{ border: "1px solid var(--border)", background: "var(--bg-surface)" }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="form-label">{ar ? "الاسم الكامل *" : "Full Name *"}</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="form-input w-full"
                placeholder={ar ? "مثال: الحاج أحمد / الطفل يوسف" : "Name"}
              />
            </div>
            <div>
              <label className="form-label">{ar ? "صلة القرابة" : "Relation"}</label>
              <select
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                className="form-input w-full"
              >
                {RELATIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {ar ? r.ar : r.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="form-label">{ar ? "الجنس" : "Gender"}</label>
              <select value={gender} onChange={(e) => setGender(e.target.value)} className="form-input w-full">
                <option value="male">{ar ? "ذكر" : "Male"}</option>
                <option value="female">{ar ? "أنثى" : "Female"}</option>
              </select>
            </div>
            <div>
              <label className="form-label">{ar ? "الميلاد" : "DOB"}</label>
              <input
                type="date"
                dir="ltr"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="form-input w-full"
              />
            </div>
            <div>
              <label className="form-label">{ar ? "فصيلة الدم" : "Blood"}</label>
              <select value={bloodType} onChange={(e) => setBloodType(e.target.value)} className="form-input w-full">
                <option value="">—</option>
                {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">{ar ? "الهاتف" : "Phone"}</label>
              <input
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="07XXXXXXXXX"
                className="form-input w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="form-label">{ar ? "رقم الهوية الوطنية (للتعبئة السريعة بالحجز)" : "National ID"}</label>
              <input
                dir="ltr"
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                className="form-input w-full font-mono"
              />
            </div>
            <div>
              <label className="form-label">{ar ? "حساسية دوائية معروفة" : "Allergies"}</label>
              <input
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder={ar ? "مثال: بنسلين" : "e.g. Penicillin"}
                className="form-input w-full"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" onClick={() => setAdding(false)}>
              {ar ? "إلغاء" : "Cancel"}
            </Button>
            <Button type="submit" loading={saving}>
              {ar ? "حفظ في عائلتي" : "Save Member"}
            </Button>
          </div>
        </form>
      )}

      {members.length === 0 ? (
        <div
          className="rounded-2xl py-12 text-center text-sm"
          style={{ border: "1px dashed var(--border)", color: "var(--text-3)" }}
        >
          {ar
            ? "لم تضف أفراد عائلتك بعد — أضف والديك أو أطفالك لتسهيل الحجز لهم دائماً."
            : "No family members added yet."}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {members.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl p-4 flex items-center justify-between gap-3"
              style={{ border: "1px solid var(--border)", background: "var(--bg-surface)" }}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm" style={{ color: "var(--text-1)" }}>
                    {m.name}
                  </span>
                  <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-bold text-sky-400">
                    {relationLabel(m.relation)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs" style={{ color: "var(--text-3)" }}>
                  {m.nationalId && (
                    <span className="font-mono flex items-center gap-1" dir="ltr">
                      <CreditCard className="h-3 w-3 text-amber-400" />
                      {m.nationalId}
                    </span>
                  )}
                  {m.bloodType && (
                    <span className="flex items-center gap-1 text-rose-400 font-bold" dir="ltr">
                      <Droplets className="h-3 w-3" />
                      {m.bloodType}
                    </span>
                  )}
                  {m.allergies && (
                    <span className="flex items-center gap-1 text-amber-400">
                      <ShieldAlert className="h-3 w-3" />
                      {m.allergies}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleRemove(m.id)}
                className="p-2 rounded-xl text-rose-400 hover:bg-rose-500/10 transition"
                title={ar ? "حذف" : "Remove"}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
