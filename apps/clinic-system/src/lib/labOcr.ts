import { createRequire } from "module";
import fs from "fs";
import os from "os";
import path from "path";

const require = createRequire(import.meta.url);

function tesseractRoot(): string {
  const candidates = [
    path.join(process.cwd(), "node_modules", "tesseract.js"),
    path.join(process.cwd(), "..", "..", "node_modules", "tesseract.js"),
    path.join(process.cwd(), "..", "node_modules", "tesseract.js"),
  ];
  try {
    candidates.unshift(path.dirname(require.resolve("tesseract.js/package.json")));
  } catch {
    // Fall through to filesystem candidates when the bundler hides the package path.
  }
  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, "package.json"))) return candidate;
  }
  throw new Error("tesseract.js package was not found");
}

export async function recognizeLabImage(buffer: Buffer): Promise<string> {
  const { createWorker, PSM } = await import("tesseract.js");
  const root = tesseractRoot();
  const worker = await createWorker(["eng", "ara"], 1, {
    cachePath: path.join(os.tmpdir(), "tesseract-cache"),
    workerPath: path.join(root, "src", "worker-script", "node", "index.js"),
    workerBlobURL: false,
    logger: () => {},
  });
  try {
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
      preserve_interword_spaces: "1",
    });
    const { data } = await worker.recognize(buffer);
    return (data.text ?? "").trim();
  } finally {
    await worker.terminate();
  }
}
