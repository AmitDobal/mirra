import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

import { users } from "./auth";

const nowMs = sql`(unixepoch() * 1000)`;

/**
 * AMI-236: user workout templates ("My workouts"). `exercises_json` holds StoredTemplateExercise[]
 * (1..20, see services/template-validate.ts). `client_key` = Idempotency-Key of the creating request.
 */
export const workoutTemplates = sqliteTable(
  "workout_templates",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** manual | ai | session */
    source: text("source").notNull().default("manual"),
    exercisesJson: text("exercises_json").notNull(),
    exerciseCount: integer("exercise_count").notNull(),
    version: integer("version").notNull().default(1),
    clientKey: text("client_key"),
    timesUsed: integer("times_used").notNull().default(0),
    lastUsedAt: integer("last_used_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
  },
  (t) => [
    index("workout_templates_user_updated_idx").on(t.userId, t.updatedAt),
    uniqueIndex("workout_templates_user_client_key_uq").on(t.userId, t.clientKey).where(sql`client_key IS NOT NULL`),
  ],
);
