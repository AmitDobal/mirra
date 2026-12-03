import { sql } from "drizzle-orm";
import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

import { users } from "./auth";
import { workouts } from "./plans";
import { workoutTemplates } from "./templates";

const nowMs = sql`(unixepoch() * 1000)`;

export const workoutSessions = sqliteTable(
  "workout_sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workoutId: text("workout_id").references(() => workouts.id, { onDelete: "set null" }),
    startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
    endedAt: integer("ended_at", { mode: "timestamp_ms" }),
    rpe: integer("rpe"),
    notes: text("notes"),
    totalsJson: text("totals_json"),
    /** AMI-236: session started from a template (null when the template is deleted). */
    templateId: text("template_id").references(() => workoutTemplates.id, { onDelete: "set null" }),
    /** AMI-236: title snapshot (template name); survives template edit / delete. */
    title: text("title"),
  },
  (t) => [
    index("workout_sessions_user_started_idx").on(t.userId, t.startedAt),
    index("workout_sessions_template_idx").on(t.templateId),
  ],
);

export const setLogs = sqliteTable(
  "set_logs",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id")
      .notNull()
      .references(() => workoutSessions.id, { onDelete: "cascade" }),
    exerciseId: text("exercise_id"),
    exerciseName: text("exercise_name").notNull(),
    setIndex: integer("set_index").notNull(),
    weightKg: real("weight_kg"),
    reps: integer("reps"),
    completed: integer("completed", { mode: "boolean" }).notNull().default(false),
    loggedAt: integer("logged_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
    /** Exercise library id or `tag:*`; backfilled by the strength recompute (AMI-165). */
    canonicalId: text("canonical_id"),
  },
  (t) => [
    index("set_logs_session_idx").on(t.sessionId),
    index("set_logs_canonical_idx").on(t.canonicalId),
  ],
);

export const meals = sqliteTable(
  "meals",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    eatenAt: integer("eaten_at", { mode: "timestamp_ms" }).notNull(),
    name: text("name").notNull(),
    mealSlot: text("meal_slot").notNull(),
    kcal: integer("kcal").notNull(),
    proteinG: real("protein_g").notNull().default(0),
    carbsG: real("carbs_g").notNull().default(0),
    fatG: real("fat_g").notNull().default(0),
    mediaId: text("media_id"),
    fiberG: integer("fiber_g"),
    sugarG: integer("sugar_g"),
    sodiumMg: integer("sodium_mg"),
    ingredientsJson: text("ingredients_json"),
    warningsJson: text("warnings_json"),
    /** none | pending | ready | failed */
    analysisStatus: text("analysis_status").notNull().default("none"),
    analysisSource: text("analysis_source"),
    estimateConfidence: real("estimate_confidence"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
  },
  (t) => [index("meals_user_eaten_idx").on(t.userId, t.eatenAt)],
);

export const checkIns = sqliteTable(
  "check_ins",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    localDate: text("local_date").notNull(),
    status: text("status").notNull(),
    note: text("note"),
    triggeredRebuild: integer("triggered_rebuild", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
  },
  (t) => [uniqueIndex("check_ins_user_date_uq").on(t.userId, t.localDate)],
);

export const waterLogs = sqliteTable(
  "water_logs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    localDate: text("local_date").notNull(),
    ml: integer("ml").notNull(),
    loggedAt: integer("logged_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
  },
  (t) => [index("water_logs_user_date_idx").on(t.userId, t.localDate)],
);
