import { readPatientLabPhoto } from "@/app/actions/labPhotoRead";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const result = await readPatientLabPhoto(formData);
    const status = result.success ? 200 : result.error === "unauthorized" ? 401 : 400;
    return Response.json(result, { status });
  } catch (error) {
    console.error("[lab-photo] route failed", error);
    return Response.json({ success: false, error: "ocr_failed" }, { status: 500 });
  }
}
