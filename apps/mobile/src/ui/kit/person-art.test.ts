/** Person art (AMI-233, docs/02-design/r6-sex-imagery.md): one resolver, a pair per slot, prefer-not → male. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

import {
  ART_SEXES,
  PERSON_ART,
  PERSON_SLOTS,
  artSex,
  personArtFile,
  personSlotForLift,
  resolvePersonSex,
} from "./person-art";

const SRC = path.resolve(import.meta.dirname, "../..");
const DIR = path.resolve(SRC, "../assets/cutouts");
/** 640 px athlete cutout budget (spec r5-revamp §5). */
const MAX_BYTES = 50 * 1024;
/** Exercise demo poses (AMI-239): 416 px, drawn at most 208 pt. */
const DEMO_MAX_BYTES = 27 * 1024;
const SCENE_SLOTS = ["squat", "curl", "run", "rest", "press"];

test("only Female picks the woman; prefer-not, unknown and no answer pick the man", () => {
  assert.equal(artSex("female"), "female");
  for (const v of ["male", "prefer_not", "unspecified", "", "FEMALE", null, undefined, 3, {}]) {
    assert.equal(artSex(v), "male", String(v));
  }
});

test("every slot ships both variants: transparent WebP, inside the budget, wired to its file", () => {
  const src = readFileSync(path.join(import.meta.dirname, "person-art.ts"), "utf8");
  for (const slot of PERSON_SLOTS) {
    const files = new Set<string>();
    for (const sex of ART_SEXES) {
      const { file } = PERSON_ART[slot][sex];
      assert.equal(file, `${slot}-${sex}.webp`);
      assert.ok(src.includes(`require("../../../assets/cutouts/${file}")`), `${file} is not required`);
      const full = path.join(DIR, file);
      const head = readFileSync(full).subarray(0, 32);
      assert.equal(head.subarray(8, 12).toString("latin1"), "WEBP", file);
      assert.equal(head.subarray(12, 16).toString("latin1"), "VP8X", `${file} has no alpha`);
      assert.ok((head[20] ?? 0) & 0x10, `${file} has no alpha`);
      const budget = SCENE_SLOTS.includes(slot) ? MAX_BYTES : DEMO_MAX_BYTES;
      assert.ok(statSync(full).size <= budget, `${file} is ${statSync(full).size} bytes`);
      files.add(file);
    }
    assert.equal(files.size, 2, `${slot} uses one file for both sexes`);
    assert.ok(PERSON_ART[slot].label.length > 0);
  }
});

test("each slot follows the sex value", () => {
  for (const slot of PERSON_SLOTS) {
    assert.equal(personArtFile(slot, "female"), `${slot}-female.webp`);
    for (const v of ["male", "prefer_not", "unspecified", null, undefined]) {
      assert.equal(personArtFile(slot, v), `${slot}-male.webp`);
    }
  }
});

test("sex source: draft while the quiz is open, then server, then local, then male", () => {
  const open = (sex: unknown) => ({ sex, completed: false });
  const done = (sex: unknown) => ({ sex, completed: true });
  // Before the sex step: nothing known anywhere.
  assert.equal(resolvePersonSex({ draft: open(null), remote: undefined, local: null }), "male");
  // Answered in the quiz.
  assert.equal(resolvePersonSex({ draft: open("female"), remote: undefined, local: null }), "female");
  assert.equal(resolvePersonSex({ draft: open("male"), remote: undefined, local: null }), "male");
  assert.equal(resolvePersonSex({ draft: open("prefer_not"), remote: undefined, local: null }), "male");
  // Redoing the quiz on a device that holds an old profile: the new answer wins.
  assert.equal(resolvePersonSex({ draft: open("female"), remote: "male", local: "male" }), "female");
  assert.equal(resolvePersonSex({ draft: open("prefer_not"), remote: "female", local: "female" }), "male");
  // Signed in on a new phone: no draft, the server profile decides.
  assert.equal(resolvePersonSex({ draft: open(null), remote: "female", local: null }), "female");
  // After onboarding the profile wins over the old draft.
  assert.equal(resolvePersonSex({ draft: done("male"), remote: "female", local: "male" }), "female");
  // Changed later in You → Details, including to "Prefer not to say" (stored as unspecified).
  assert.equal(resolvePersonSex({ draft: done("female"), remote: "male", local: "female" }), "male");
  assert.equal(resolvePersonSex({ draft: done("female"), remote: "unspecified", local: "female" }), "male");
  // Offline before /me lands: the local row, then the finished draft.
  assert.equal(resolvePersonSex({ draft: done("male"), remote: undefined, local: "female" }), "female");
  assert.equal(resolvePersonSex({ draft: done("female"), remote: undefined, local: null }), "female");
  // Junk from storage or the server never throws and never picks the woman.
  assert.equal(resolvePersonSex({ draft: done(42), remote: "other", local: {} }), "male");
});

test("lift thumbnails: the pose follows the movement, and always resolves to a slot", () => {
  assert.equal(personSlotForLift("Barbell Bench Press", 0), "press");
  assert.equal(personSlotForLift("Seated Cable Row", 0), "curl");
  assert.equal(personSlotForLift("Goblet Squat", 0), "squat");
  assert.equal(personSlotForLift("Easy run", 0), "run");
  assert.equal(personSlotForLift("Lower day", 0), "squat");
  assert.equal(personSlotForLift("Upper day", 0), "press");
  for (const i of [0, 1, 2, 3, -1, 2.7]) assert.ok(PERSON_SLOTS.includes(personSlotForLift("", i)));
});

test("no screen draws a person without the resolver", () => {
  const offenders: string[] = [];
  const athleteFile = new RegExp(`assets/cutouts/(${PERSON_SLOTS.join("|")})-`);
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.tsx?$/.test(name) && !/\.test\.ts$/.test(name)) {
        const rel = path.relative(SRC, full);
        const text = readFileSync(full, "utf8");
        // The cutout files are required in one place.
        if (athleteFile.test(text) && rel !== "ui/kit/person-art.ts") offenders.push(rel);
        // Old Stitch people photos are not shown as the user any more.
        if (/exercise-photo|onboarding\/imagery|\b(s06Target|s11GeneratingWeek|s12WeekReveal|s13Paywall|s15Today)\b/.test(text)) offenders.push(rel);
        // Exercise demo photos (one sex each) are gone: the detail hero is a resolver cutout (AMI-239).
        if (/\b(s25ExerciseHub|s26ExerciseDetail|s27ExerciseSwapAdd|s36ExerciseAnatomyV2|heroSource|thumbSource)\b/.test(text)) offenders.push(rel);
      }
    }
  };
  walk(SRC);
  assert.deepEqual(offenders, []);
});

test("the slot list and the art table are the same set, and no cutout file is left unused", () => {
  assert.deepEqual([...PERSON_SLOTS].sort(), Object.keys(PERSON_ART).sort());
  assert.equal(new Set(PERSON_SLOTS).size, PERSON_SLOTS.length);
  const wired = new Set(PERSON_SLOTS.flatMap((slot) => ART_SEXES.map((sex) => PERSON_ART[slot][sex].file)));
  const onDisk = readdirSync(DIR).filter((f) => /-(female|male)\.webp$/.test(f));
  assert.deepEqual(onDisk.filter((f) => !wired.has(f)), []);
});

test("anatomy figures read the sex from the same hook as the cutouts (AMI-239)", () => {
  const hook = readFileSync(path.join(SRC, "features/exercise/body-map/use-profile-sex.ts"), "utf8");
  assert.ok(/return usePersonSex\(\)/.test(hook), "useProfileSex must return usePersonSex()");
  assert.ok(!/pickProfileSex/.test(hook));
});
