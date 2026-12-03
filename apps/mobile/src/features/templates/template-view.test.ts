import assert from "node:assert/strict";
import { test } from "node:test";

import { AiTemplateBodySchema, CreateTemplateBodySchema, type TemplateDraft, type TemplateExercise } from "@mirra/contracts";

import { ASK, EDITOR, MY_WORKOUTS, PICKER, SAVE_SESSION, TEMPLATE_ERRORS } from "@/content/templates";
import { sessionTarget } from "@/features/workout/start-target";

import { EMPTY_ASK, askBody, askErrorLine, draftCreateBody } from "./ask-model";
import { deleteSucceeded, templateErrorKind, templateErrorText } from "./template-errors";
import {
  askVoltGate,
  atCap,
  canSaveSession,
  cardLine,
  draftLabels,
  draftUsable,
  missingCount,
  rowLine,
  sessionName,
  sortTemplates,
  sourceTag,
  startCheck,
} from "./template-view";

const row = (id: string, over: Partial<TemplateExercise> = {}): TemplateExercise => ({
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

const IDLE = { sessionId: null, sessionSource: "none", finished: false };
const apiError = (status: number, code = "http_error") => Object.assign(new Error(code), { status, code });

test("row and card lines", () => {
  assert.equal(rowLine(row("a")), "3 sets · 8 to 12 reps · rest 90 s");
  assert.equal(rowLine(row("a", { sets: 1, repsMin: 5, repsMax: 5, restSec: 0 })), "1 set · 5 reps");
  assert.equal(rowLine(row("plank", { scoring: "time", repsMin: 30, repsMax: 45, restSec: 45 })), "3 sets · 30 to 45 s · rest 45 s");
  assert.equal(cardLine({ exerciseCount: 6, estimatedMin: 45 }), "6 exercises · about 45 min");
  assert.equal(cardLine({ exerciseCount: 1, estimatedMin: 5 }), "1 exercise · about 5 min");
});

test("only AI workouts carry a tag", () => {
  assert.equal(sourceTag("ai"), "Volt made");
  assert.equal(sourceTag("manual"), null);
  assert.equal(sourceTag("session"), null);
});

test("start: maps to the HUD shape and opens the session with templateId", () => {
  const check = startCheck({ id: "tpl_1", name: "Push day", exercises: [row("bench"), row("plank", { scoring: "time", repsMin: 30, repsMax: 45 })] }, IDLE);
  assert.equal(check.kind, "ok");
  if (check.kind !== "ok") return;
  assert.equal(check.workout.title, "Push day");
  assert.deepEqual(sessionTarget(check.workout.id), { templateId: "tpl_1" });
  assert.deepEqual(
    check.workout.exercises.map((e) => [e.id, e.targetSets, e.targetReps, e.restSec, e.canonicalId]),
    [
      ["tx_bench", 3, "8-12", 90, "bench"],
      ["tx_plank", 3, "30-45s", 90, "plank"],
    ],
  );
  assert.equal(check.skipped, 0);
});

test("start: a lift that left the library is skipped; all missing = nothing to run", () => {
  const mixed = startCheck({ id: "t", name: "n", exercises: [row("a"), row("gone", { missing: true })] }, IDLE);
  assert.equal(mixed.kind, "ok");
  if (mixed.kind === "ok") {
    assert.equal(mixed.workout.exercises.length, 1);
    assert.equal(mixed.skipped, 1);
  }
  assert.equal(startCheck({ id: "t", name: "n", exercises: [row("gone", { missing: true })] }, IDLE).kind, "empty");
  assert.equal(missingCount([row("a"), row("b", { missing: true })]), 1);
});

test("start guard: one live workout at a time; a finished one does not block", () => {
  const t = { id: "t", name: "n", exercises: [row("a")] };
  assert.equal(startCheck(t, { sessionId: "s", sessionSource: "api", finished: false }).kind, "live");
  assert.equal(startCheck(t, { sessionId: null, sessionSource: "pending", finished: false }).kind, "live");
  assert.equal(startCheck(t, { sessionId: "s", sessionSource: "local", finished: false }).kind, "live");
  assert.equal(startCheck(t, { sessionId: "s", sessionSource: "api", finished: true }).kind, "ok");
});

test("cap: 0, 1 and 49 workouts can add; 50 cannot", () => {
  for (const n of [0, 1, 49]) assert.equal(atCap(n, 50), false);
  assert.equal(atCap(50, 50), true);
  assert.equal(atCap(51, 50), true);
  assert.equal(atCap(3, 0), false); // limits not loaded: the server decides
});

test("free, expired: Ask Volt opens the paywall, never the request; trial and Pro open the screen", () => {
  assert.equal(askVoltGate(false), "paywall");
  assert.equal(askVoltGate(true), "open");
});

test("errors: limit, conflict, gone, offline, rate, invalid", () => {
  assert.equal(templateErrorKind(apiError(409, "limit_reached")), "limit");
  assert.equal(templateErrorKind(apiError(409, "conflict")), "conflict");
  assert.equal(templateErrorKind(apiError(404, "not_found")), "gone");
  assert.equal(templateErrorKind(apiError(429, "rate_limited")), "rate");
  assert.equal(templateErrorKind(apiError(400, "validation_error")), "invalid");
  assert.equal(templateErrorKind(apiError(500)), "unknown");
  assert.equal(templateErrorKind(new TypeError("Network request failed")), "offline");
  assert.equal(templateErrorKind(null), "offline");
  assert.equal(templateErrorText("limit", 50), "You have 50 workouts. Delete one to add another");
  assert.equal(templateErrorText("conflict", 50), TEMPLATE_ERRORS.conflict);
  assert.equal(deleteSucceeded(apiError(404)), true);
  assert.equal(deleteSucceeded(apiError(500)), false);
  assert.equal(deleteSucceeded(new Error("offline")), false);
});

test("Ask Volt body: only what was picked, and it passes the contract", () => {
  assert.deepEqual(askBody(EMPTY_ASK), {});
  const body = askBody({ focus: "push", minutes: 45, goal: "muscle", days: 4, note: "  no jumping  " });
  assert.deepEqual(body, { focus: ["push"], durationMin: 45, goal: "muscle", daysPerWeek: 4, request: "no jumping" });
  AiTemplateBodySchema.parse(body);
  assert.equal(askBody({ ...EMPTY_ASK, note: "x".repeat(400) }).request?.length, 200);
});

test("Ask Volt errors: still building, daily limit, plain failure", () => {
  assert.equal(askErrorLine(apiError(409)), ASK.busy);
  assert.equal(askErrorLine(apiError(429)), ASK.limit);
  assert.equal(askErrorLine(apiError(500)), ASK.failed);
  assert.equal(askErrorLine(new Error("offline")), ASK.failed);
});

const draft: TemplateDraft = { name: " Push day ", source: "ai", estimatedMin: 45, exercises: [row("bench", { note: "slow" })] };

test("draft: a model draft is tagged and saved as AI; the fallback is labelled and saved as plain", () => {
  assert.deepEqual(draftLabels("openai", 0), { tag: "Volt made", notes: [] });
  assert.deepEqual(draftLabels("openai", 2), { tag: "Volt made", notes: [ASK.adjusted(2)] });
  assert.deepEqual(draftLabels("heuristic", 3), { tag: null, notes: [ASK.heuristic] });
  const ai = CreateTemplateBodySchema.parse(draftCreateBody(draft, "openai"));
  assert.equal(ai.source, "ai");
  assert.equal(ai.name, "Push day");
  assert.deepEqual(ai.exercises[0], { exerciseId: "bench", sets: 3, repsMin: 8, repsMax: 12, restSec: 90, note: "slow" });
  assert.equal(draftCreateBody(draft, "heuristic").source, "manual");
});

test("draft: an empty or nameless draft is not shown", () => {
  assert.equal(draftUsable(draft), true);
  assert.equal(draftUsable({ ...draft, exercises: [] }), false);
  assert.equal(draftUsable({ ...draft, name: "  " }), false);
  assert.equal(draftUsable(null), false);
});

test("save from a session: server session with a logged lift only", () => {
  assert.equal(canSaveSession("api", 2), true);
  assert.equal(canSaveSession("pending", 1), true);
  assert.equal(canSaveSession("local", 2), false); // offline session: no server row
  assert.equal(canSaveSession("none", 2), false);
  assert.equal(canSaveSession("api", 0), false);
  assert.equal(sessionName("Push day"), "Push day");
  assert.equal(sessionName("No workout loaded"), "");
  assert.equal(sessionName(null), "");
});

test("list order: newest first", () => {
  assert.deepEqual(
    sortTemplates([{ updatedAt: 1 }, { updatedAt: 3 }, { updatedAt: 2 }]).map((t) => t.updatedAt),
    [3, 2, 1],
  );
});

test("copy: the word template is never shown, nothing says unlock, no line ends with a full stop", () => {
  const lines: string[] = [];
  const walk = (v: unknown): void => {
    if (typeof v === "string") lines.push(v);
    else if (typeof v === "function") {
      // Formatters take a count, a name or a list of names.
      const fn = v as (arg: unknown) => unknown;
      for (const arg of [2, "Bench press", ["Sled push"]]) {
        try {
          lines.push(String(fn(arg)));
        } catch {
          /* wrong argument kind for this formatter */
        }
      }
    }
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  [MY_WORKOUTS, EDITOR, PICKER, ASK, SAVE_SESSION, TEMPLATE_ERRORS].forEach(walk);
  assert.ok(lines.length > 60);
  for (const l of lines) {
    assert.doesNotMatch(l, /template/i, l);
    assert.doesNotMatch(l, /unlock/i, l);
    assert.doesNotMatch(l, /\.$/, l);
    assert.doesNotMatch(l, /—/, l);
  }
});
