// ffmpeg / sharp helpers for the motion pipeline: encode, poster, SSIM, pixels.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, statSync, writeFileSync } from "node:fs";

import { FPS } from "../clips.config.mjs";

const run = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 28, ...opts });

export function ffmpeg(args) {
  return run("ffmpeg", ["-hide_banner", "-nostdin", "-y", "-v", "error", ...args]);
}

/**
 * PNG master sequence -> H.264 High, yuv420p, BT.709 limited, 30 fps, no audio,
 * +faststart. Threads are pinned so a re-run is byte-stable.
 */
export function encodeMp4(frameDir, out, { w, h, crf }) {
  ffmpeg([
    "-framerate", String(FPS),
    "-i", `${frameDir}/frame_%06d.png`,
    "-vf", `scale=${w}:${h}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p`,
    "-an",
    "-c:v", "libx264",
    "-preset", "veryslow",
    "-tune", "animation",
    "-crf", String(crf),
    "-profile:v", "high",
    "-level", "4.0",
    "-pix_fmt", "yuv420p",
    "-color_range", "tv",
    "-colorspace", "bt709",
    "-color_primaries", "bt709",
    "-color_trc", "bt709",
    "-threads", "4",
    "-x264-params", "keyint=300:min-keyint=300:aq-mode=3",
    "-map_metadata", "-1",
    "-fflags", "+bitexact",
    "-flags:v", "+bitexact",
    "-movflags", "+faststart",
    out,
  ]);
  return statSync(out).size;
}

async function loadSharp() {
  try {
    return (await import("sharp")).default;
  } catch {
    throw new Error("sharp not found: run `npm install` at the repo root (it comes with wrangler)");
  }
}

/** Corner pixels (3 px inset) of a poster image, as RGB triples. */
export async function posterCorners(file) {
  const sharp = await loadSharp();
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => {
    const o = (y * info.width + x) * info.channels;
    return [data[o], data[o + 1], data[o + 2]];
  };
  const r = info.width - 4;
  const b = info.height - 4;
  return [px(3, 3), px(r, 3), px(3, b), px(r, b)];
}

/** WebP poster from one master frame; steps quality down until it fits. */
export async function writePoster(pngPath, out, { w, h, budget }) {
  const sharp = await loadSharp();
  for (let q = 80; q >= 40; q -= 5) {
    const buf = await sharp(pngPath).resize(w, h).webp({ quality: q, effort: 6, smartSubsample: true }).toBuffer();
    if (buf.length <= budget || q === 40) {
      writeFileSync(out, buf);
      return { bytes: buf.length, quality: q };
    }
  }
  throw new Error("unreachable");
}

/** SSIM (All) between two still images. */
export function ssimStill(a, b) {
  const res = spawnSync("ffmpeg", ["-hide_banner", "-nostdin", "-i", a, "-i", b, "-lavfi", "ssim", "-f", "null", "-"], {
    encoding: "utf8",
  });
  return parseSsim(res.stderr);
}

function parseSsim(text) {
  const m = /All:([0-9.]+)/.exec(text);
  if (!m) throw new Error(`no SSIM in ffmpeg output: ${text.slice(-300)}`);
  return Number(m[1]);
}

/** Decode frame `index` of an MP4 (or a still) to RGB24 and read its corner pixels. */
export function cornerPixels(file, { w, h, index = 0 }) {
  const raw = run("ffmpeg", [
    "-hide_banner", "-nostdin", "-v", "error", "-i", file,
    "-vf", `select=eq(n\\,${index}),scale=in_color_matrix=bt709:in_range=tv,format=rgb24`,
    "-frames:v", "1", "-f", "rawvideo", "-",
  ]);
  const px = (x, y) => {
    const o = (y * w + x) * 3;
    return [raw[o], raw[o + 1], raw[o + 2]];
  };
  const i = 3;
  return [px(i, i), px(w - 1 - i, i), px(i, h - 1 - i), px(w - 1 - i, h - 1 - i)];
}

export function hexToRgb(hex) {
  const v = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
}

/** Read a token value from kinetic.css. */
export function cssToken(cssPath, name) {
  const m = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(readFileSync(cssPath, "utf8"));
  if (!m) throw new Error(`token --${name} not found in ${cssPath}`);
  return hexToRgb(m[1]);
}
