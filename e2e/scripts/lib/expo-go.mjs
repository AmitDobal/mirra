/** Locate (or download once) the Expo Go client that matches the app's SDK. */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { run } from "../../runner/exec.mjs";

const CACHE = path.resolve(import.meta.dirname, "../../.cache");

const sdkMajor = (repoRoot) => {
  const pkg = JSON.parse(readFileSync(path.join(repoRoot, "apps/mobile/package.json"), "utf8"));
  return String(pkg.dependencies.expo).replace(/[^\d.]/g, "").split(".")[0];
};

const clientInfo = async (major) => {
  const res = await fetch("https://api.expo.dev/v2/versions/latest");
  const json = await res.json();
  const sdk = json.data.sdkVersions[`${major}.0.0`];
  if (!sdk) throw new Error(`Expo versions API has no SDK ${major}`);
  return sdk;
};

const download = async (url, file) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download ${url} -> ${res.status}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
};

/** Path to an Expo Go .app for the iOS simulator. */
export const iosExpoGo = async (repoRoot) => {
  if (process.env.E2E_EXPO_GO_APP) return process.env.E2E_EXPO_GO_APP;
  const major = sdkMajor(repoRoot);
  const expoCache = path.join(os.homedir(), ".expo/ios-simulator-app-cache");
  const hit = existsSync(expoCache)
    ? readdirSync(expoCache).filter((d) => d.startsWith(`Expo-Go-${major}.`)).sort().pop()
    : null;
  if (hit) return path.join(expoCache, hit);
  const sdk = await clientInfo(major);
  const dir = path.join(CACHE, `Expo-Go-${sdk.iosClientVersion}.app`);
  if (existsSync(dir)) return dir;
  mkdirSync(dir, { recursive: true });
  const tgz = `${dir}.tar.gz`;
  console.log(`[e2e] downloading Expo Go ${sdk.iosClientVersion} (iOS simulator)…`);
  await download(sdk.iosClientUrl, tgz);
  await run("tar", ["-xzf", tgz, "-C", dir], { timeout: 300_000 });
  return dir;
};

/** Path to the Expo Go APK (downloaded once into e2e/.cache). */
export const androidExpoGo = async (repoRoot) => {
  if (process.env.E2E_EXPO_GO_APK) return process.env.E2E_EXPO_GO_APK;
  const major = sdkMajor(repoRoot);
  const sdk = await clientInfo(major);
  mkdirSync(CACHE, { recursive: true });
  const apk = path.join(CACHE, `Expo-Go-${sdk.androidClientVersion}.apk`);
  if (!existsSync(apk)) {
    console.log(`[e2e] downloading Expo Go ${sdk.androidClientVersion} (Android)…`);
    await download(sdk.androidClientUrl, apk);
  }
  return { apk, version: sdk.androidClientVersion };
};
