import type { AiTemplateBody, CoachReviseBody, CoachReviseResponse, LibraryEquipmentId, TemplateFocus } from "@mirra/contracts";

import { draftTemplateWithCredits, resolveTemplateInput } from "../template-draft";
import type { MealPlanCtx } from "../meal-plan-draft";

/**
 * AMI-236 owner decision: typed plan-chat requests ("make me a push workout", "give me a quick
 * hotel leg workout") return a `template_draft` action instead of a plan edit. Same generator,
 * credits (`template_gen`) and validation as `POST /v1/templates/ai`; Pro only (the revise route
 * gates first). Deterministic detection: edits of the existing plan never match.
 */

const VERB = /\b(make|build|create|give|design|draft|write|generate|put together|need|want|got)\b/i;
const NOUN = /\b(workouts?|sessions?|routines?|templates?|circuit)\b/i;
const FOCUS_DAY = /\b(push|pull|legs?|leg|upper|lower|arms?|chest|back|shoulders?|glutes?|core|abs|full[ -]?body)\s+(day|workout|session|routine)\b/i;
/** References to the user's existing plan / meals → a revise turn, never a new template. */
const PLAN_EDIT =
  /\b(today'?s?|tonight|tomorrow'?s?|yesterday|my (workout|plan|week|session|routine|program)|this week|next week|weekly|add|swap|replace|instead|(mon|tues|wednes|thurs|fri|satur|sun)days?|weekends?|shorter|longer|harder|easier|remove|delete|drop|move|reschedule|change|rebuild|meals?|lunch|dinner|breakfast|snack|diet|\d+[ -]?day (plan|split))\b/i;

const FOCUS_WORDS: [RegExp, TemplateFocus][] = [
  [/full[ -]?body/i, "full_body"],
  [/\bupper\b/i, "upper"],
  [/\blower\b/i, "lower"],
  [/\bpush\b/i, "push"],
  [/\bpull\b/i, "pull"],
  [/\blegs?\b|\bquads?\b|\bhamstrings?\b/i, "legs"],
  [/\bcore\b|\babs\b/i, "core"],
  [/\bchest\b|\bpecs?\b/i, "chest"],
  [/\bback\b(?! pain)|\blats\b/i, "back"],
  [/\bshoulders?\b|\bdelts?\b/i, "shoulders"],
  [/\barms?\b|\bbiceps?\b|\btriceps?\b/i, "arms"],
  [/\bglutes?\b|\bbooty\b|\bbutt\b/i, "glutes"],
];

const GEAR_WORDS: [RegExp, LibraryEquipmentId][] = [
  [/\bdumb ?bells?\b|\bdbs?\b/i, "dumbbells"],
  [/\bbands?\b/i, "bands"],
  [/\bkettle ?bells?\b|\bkbs?\b/i, "kettlebell"],
  [/\bbarbells?\b/i, "barbell"],
  [/\bcables?\b/i, "cables"],
  [/\bmachines?\b/i, "machines"],
  [/\bbench\b(?! press)/i, "bench"],
];

const INJURY = /\b(bad|sore|injured|hurt(?:ing)?|weak|painful|tweaked)\s+(knees?|shoulders?|back|lower back|wrists?|elbows?|hips?)\b|\b(knee|shoulder|back|wrist|elbow|hip)\s+(pain|injury|issues?)\b/gi;
const AVOID = /\b(?:avoid|without|skip|no)\s+([a-z][a-z -]{2,30}?)(?=[,.;!?]|\s+(?:and|but|please|for|in)\b|$)/gi;

/** Template request fields from a chat message, or null when it is not a "make me a workout" ask. */
export const detectTemplateRequest = (message: string): AiTemplateBody | null => {
  const text = message.trim();
  if (text.length > 400 || PLAN_EDIT.test(text)) return null;
  if (!(VERB.test(text) && NOUN.test(text)) && !FOCUS_DAY.test(text)) return null;

  const focus = FOCUS_WORDS.filter(([re]) => re.test(text)).map(([, f]) => f).slice(0, 4);
  const minutes = /(\d{2,3})\s*(?:-|\s)?(?:min|mins|minutes?)\b/i.exec(text)?.[1];
  const quick = /\b(quick|short|fast)\b/i.test(text) ? 20 : undefined;
  const bodyweightOnly = /\b(no equipment|no gear|bodyweight|body weight|no gym|at home with nothing)\b/i.test(text);
  const hotel = /\bhotel\b/i.test(text);
  const gear = GEAR_WORDS.filter(([re]) => re.test(text)).map(([, g]) => g);
  const equipment: LibraryEquipmentId[] | undefined = bodyweightOnly
    ? ["bodyweight"]
    : gear.length
      ? [...new Set<LibraryEquipmentId>([...gear, "bodyweight"])]
      : hotel
        ? ["bodyweight", "dumbbells", "bands"]
        : undefined;
  const avoid = [
    ...[...text.matchAll(INJURY)].map((m) => m[0]),
    ...[...text.matchAll(AVOID)].map((m) => m[1]!.trim()).filter((w) => !/^(equipment|gear|gym|weights?)$/i.test(w)),
  ]
    .join(", ")
    .slice(0, 200);

  const durationMin = minutes ? Math.min(120, Math.max(15, Number(minutes))) : quick;
  return {
    ...(focus.length ? { focus } : {}),
    ...(durationMin ? { durationMin } : {}),
    ...(equipment ? { equipment } : {}),
    ...(avoid ? { avoid } : {}),
    request: text.slice(0, 200),
  };
};

export const TEMPLATE_REPLY = (name: string) => `Here is a draft: ${name}. Save it to My workouts to start it any time.`;

/**
 * The chat turn for a template ask: a draft, nothing written (only credits + usage rows).
 * Returns null when the message is a normal plan edit (or scoped / contextual).
 */
export const templateDraftTurn = async (ctx: MealPlanCtx, body: CoachReviseBody): Promise<CoachReviseResponse | null> => {
  if (body.intent || body.scope === "meal" || body.context?.mealItemId || body.context?.exerciseId) return null;
  const ask = detectTemplateRequest(body.message);
  if (!ask) return null;
  const { input } = await resolveTemplateInput(ctx.db, ctx.userId, ask);
  const result = await draftTemplateWithCredits(ctx, input);
  return {
    message: TEMPLATE_REPLY(result.draft.name),
    changes: [],
    items: [],
    applied: false,
    source: result.generator,
    draftId: null,
    expiresAt: null,
    action: { kind: "template_draft", draft: result.draft, generator: result.generator, adjusted: result.adjusted },
  };
};
