import { mkdir, copyFile, cp, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
const src = "node_modules/@mediapipe/tasks-vision",
  dir = "public/vendor";
await mkdir(dir, { recursive: true });
await cp(src + "/wasm", dir + "/wasm", { recursive: true });
await copyFile(src + "/vision_bundle.mjs", dir + "/vision.mjs");
const model = dir + "/model.tflite",
  url =
    "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite";
const expected =
  "0720bf247bd76e6594ea28fa9c6f7c5242be774818997dbbeffc4da460c723bb";
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
if (hash(await readFile(model).catch(() => "")) !== expected) {
  const bytes = execFileSync("curl", ["-fsSL", "--max-time", "120", url], {
    maxBuffer: 8 * 1024 * 1024,
  });
  if (hash(bytes) !== expected) throw Error("模型校验失败");
  await writeFile(model, bytes);
}
