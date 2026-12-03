-- AMI-236: user workout templates ("My workouts"). Additive only.
-- FK cascade: account deletion (DELETE users) removes templates; sessions keep a title snapshot.
CREATE TABLE workout_templates (
  id text PRIMARY KEY NOT NULL,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  source text NOT NULL DEFAULT 'manual',
  exercises_json text NOT NULL,
  exercise_count integer NOT NULL,
  version integer NOT NULL DEFAULT 1,
  client_key text,
  times_used integer NOT NULL DEFAULT 0,
  last_used_at integer,
  created_at integer NOT NULL DEFAULT (unixepoch() * 1000),
  updated_at integer NOT NULL DEFAULT (unixepoch() * 1000)
);
--> statement-breakpoint
CREATE INDEX workout_templates_user_updated_idx ON workout_templates (user_id, updated_at);
--> statement-breakpoint
CREATE UNIQUE INDEX workout_templates_user_client_key_uq
  ON workout_templates (user_id, client_key) WHERE client_key IS NOT NULL;
--> statement-breakpoint
-- Start-from-template: a session can point at a template instead of a plan workout.
ALTER TABLE workout_sessions ADD COLUMN template_id text REFERENCES workout_templates(id) ON DELETE SET NULL;
--> statement-breakpoint
-- Title snapshot; survives template edit / delete.
ALTER TABLE workout_sessions ADD COLUMN title text;
--> statement-breakpoint
CREATE INDEX workout_sessions_template_idx ON workout_sessions (template_id);
