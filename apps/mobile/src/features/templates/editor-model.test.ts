import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CreateTemplateBodySchema,
  UpdateTemplateBodySchema,
  type TemplateExercise,
  type WorkoutTemplate,
} from "@mirra/contracts";

import {
  BOUNDS,
  FALLBACK_LIMITS,
  addRows,
  cleanName,
  defaultDose,
  dropIndex,
  moveRow,
  patchRow,
  removeRow,
  rowFromLibrary,
  rowsFromDraft,
  rowsFromTemplate,
  signature,
  swapRow,
  toCreateBody,
  toExercises,
  validate,
} from "./editor-model";

const lift = (id: string, scoring: "load" | "reps" | "time" = "load") =>
  ({ canonicalId: id, name: id.replace(/_/g, " "), scoring }) as const;

const saved = (id: string, over: Partial<TemplateExercise> = {}): TemplateExercise => ({
  id: `tx_${id}`,
  exerciseId: id,
  name: id,
  sets: 3,
  repsMin: 8,
  repsMax: 12,
  restSec: 90,
  note: null,
  scoring: "load",
  primaryMuscle: "chest",
  missing: false,
  ...over,
});

const template = (rows: TemplateExercise[]): Pick<WorkoutTemplate, "exercises"> => ({ exercises: rows });

test("a new row gets the spec defaults: 3 sets, 8 to 12 reps, rest 90 s", () => {
  const r = rowFromLibrary(lift("bench_press"));
  assert.deepEqual([r.sets, r.repsMin, r.repsMax, r.restSec, r.note, r.missing], [3, 8, 12, 90, "", false]);
  assert.equal(r.id, undefined);
});

test("a timed lift defaults to seconds, inside the timed bounds", () => {
  const d = defaultDose("time");
  assert.deepEqual(d, { sets: 3, repsMin: 30, repsMax: 45, restSec: 45 });
  assert.ok(d.repsMin >= BOUNDS.seconds.min && d.repsMax <= BOUNDS.seconds.max);
});

test("new rows have unique keys, so the same lift can sit twice", () => {
  const a = rowFromLibrary(lift("squat"));
  const b = rowFromLibrary(lift("squat"));
  assert.notEqual(a.key, b.key);
});

test("saved rows keep their server id; draft rows drop the temp id", () => {
  const fromSaved = rowsFromTemplate(template([saved("row")]))[0]!;
  assert.equal(fromSaved.id, "tx_row");
  assert.equal(fromSaved.key, "tx_row");
  const fromDraft = rowsFromDraft(template([saved("row")]))[0]!;
  assert.equal(fromDraft.id, undefined);
  assert.notEqual(fromDraft.key, "tx_row");
});

test("add stops at the cap and reports how many did not fit", () => {
  const have = Array.from({ length: 19 }, (_, i) => rowFromLibrary(lift(`l${i}`)));
  const picked = [rowFromLibrary(lift("a")), rowFromLibrary(lift("b")), rowFromLibrary(lift("c"))];
  const res = addRows(have, picked, FALLBACK_LIMITS.maxExercises);
  assert.equal(res.rows.length, 20);
  assert.equal(res.dropped, 2);
  assert.equal(addRows(res.rows, picked, 20).dropped, 3);
  assert.equal(addRows([], picked, 20).dropped, 0);
});

test("remove and reorder", () => {
  const rows = ["a", "b", "c", "d"].map((n) => rowFromLibrary(lift(n)));
  const ids = (list: readonly { exerciseId: string }[]) => list.map((r) => r.exerciseId).join("");
  assert.equal(ids(removeRow(rows, rows[1]!.key)), "acd");
  assert.equal(ids(moveRow(rows, rows[0]!.key, 2)), "bcad");
  assert.equal(ids(moveRow(rows, rows[3]!.key, 0)), "dabc");
  assert.equal(ids(moveRow(rows, rows[0]!.key, 99)), "bcda");
  assert.equal(ids(moveRow(rows, rows[0]!.key, -5)), "abcd");
  assert.equal(ids(moveRow(rows, "nope", 1)), "abcd");
});

test("drag distance maps to an index and never leaves the list", () => {
  assert.equal(dropIndex(1, 84, 84, 5), 2);
  assert.equal(dropIndex(1, 40, 84, 5), 1);
  assert.equal(dropIndex(1, -200, 84, 5), 0);
  assert.equal(dropIndex(3, 9999, 84, 5), 4);
  assert.equal(dropIndex(0, 10, 84, 1), 0);
  assert.equal(dropIndex(0, 10, 0, 0), 0);
});

test("steppers clamp to the contract bounds", () => {
  const r = rowFromLibrary(lift("bench_press"));
  assert.equal(patchRow(r, { sets: 0 }).sets, 1);
  assert.equal(patchRow(r, { sets: 11 }).sets, 10);
  assert.equal(patchRow(r, { restSec: -15 }).restSec, 0);
  assert.equal(patchRow(r, { restSec: 615 }).restSec, 600);
  assert.equal(patchRow(r, { repsMax: 51 }).repsMax, 50);
  assert.equal(patchRow(r, { repsMin: 0 }).repsMin, 1);
  assert.equal(patchRow(r, { sets: Number.NaN }).sets, 1);
});

test("the range never inverts: min pushes max up, max pulls min down", () => {
  const r = rowFromLibrary(lift("bench_press"));
  const up = patchRow(r, { repsMin: 15 });
  assert.deepEqual([up.repsMin, up.repsMax], [15, 15]);
  const down = patchRow(r, { repsMax: 5 });
  assert.deepEqual([down.repsMin, down.repsMax], [5, 5]);
});

test("timed lifts step in seconds, 5 to 300", () => {
  const r = rowFromLibrary(lift("plank", "time"));
  assert.equal(patchRow(r, { repsMin: 0 }).repsMin, 5);
  assert.equal(patchRow(r, { repsMax: 400 }).repsMax, 300);
});

test("notes are capped at 200 and lose control characters", () => {
  const r = rowFromLibrary(lift("bench_press"));
  assert.equal(patchRow(r, { note: "x".repeat(300) }).note.length, 200);
  assert.equal(patchRow(r, { note: "slow\ndown" }).note, "slow down");
});

test("swapping a missing lift keeps sets and rest, clears the server id and the flag", () => {
  const missing = { ...rowsFromTemplate(template([saved("gone", { missing: true, sets: 5, restSec: 120 })]))[0]! };
  const next = swapRow(missing, lift("row"));
  assert.equal(next.id, undefined);
  assert.equal(next.missing, false);
  assert.deepEqual([next.exerciseId, next.sets, next.restSec, next.repsMin, next.repsMax], ["row", 5, 120, 8, 12]);
  const timed = swapRow(missing, lift("plank", "time"));
  assert.deepEqual([timed.repsMin, timed.repsMax], [30, 45]);
});

test("name: control characters out, capped at the server limit", () => {
  assert.equal(cleanName("Push\tday", 60), "Pushday");
  assert.equal(cleanName("x".repeat(80), 60).length, 60);
});

test("save needs a name and 1 to 20 lifts", () => {
  const one = [rowFromLibrary(lift("a"))];
  assert.deepEqual(validate("", one, 20), { canSave: false, reason: "name" });
  assert.deepEqual(validate("   ", one, 20), { canSave: false, reason: "name" });
  assert.deepEqual(validate("Push", [], 20), { canSave: false, reason: "empty" });
  const many = Array.from({ length: 21 }, (_, i) => rowFromLibrary(lift(`l${i}`)));
  assert.deepEqual(validate("Push", many, 20), { canSave: false, reason: "tooMany" });
  assert.deepEqual(validate("Push", many.slice(0, 20), 20), { canSave: true, reason: null });
});

test("the create body passes the contract, trimmed, with no ids for new rows", () => {
  const rows = [patchRow(rowFromLibrary(lift("bench_press")), { note: "  slow  " }), rowFromLibrary(lift("plank", "time"))];
  const body = toCreateBody("  Push day ", rows, "manual");
  const parsed = CreateTemplateBodySchema.parse(body);
  assert.equal(parsed.name, "Push day");
  assert.equal(parsed.exercises[0]!.note, "slow");
  assert.equal(parsed.exercises[1]!.note, null);
  assert.equal("id" in body.exercises[0]!, false);
});

test("the update body carries row ids and the version; 20 rows at max bounds pass", () => {
  const rows = rowsFromTemplate(
    template(Array.from({ length: 20 }, (_, i) => saved(`l${i}`, { sets: 10, repsMin: 50, repsMax: 50, restSec: 600 }))),
  );
  const parsed = UpdateTemplateBodySchema.parse({ name: "x".repeat(60), exercises: toExercises(rows), version: 3 });
  assert.equal(parsed.exercises[19]!.id, "tx_l19");
});

test("dirty check: order, dose, note and name change the signature; whitespace does not", () => {
  const rows = rowsFromTemplate(template([saved("a"), saved("b")]));
  const base = signature("Push", rows);
  assert.equal(signature(" Push ", rows), base);
  assert.notEqual(signature("Pull", rows), base);
  assert.notEqual(signature("Push", moveRow(rows, rows[0]!.key, 1)), base);
  assert.notEqual(signature("Push", [patchRow(rows[0]!, { sets: 4 }), rows[1]!]), base);
  assert.notEqual(signature("Push", [patchRow(rows[0]!, { note: "x" }), rows[1]!]), base);
  assert.notEqual(signature("Push", removeRow(rows, rows[0]!.key)), base);
});
