-- AMI-224: hard AI paywall. Dedupe repeated identical AI requests so a retry never charges twice.
-- Key = Idempotency-Key header or SHA-256 of the request body, per user + feature. Additive only.
-- FK cascade: account deletion (DELETE users) removes the rows.
CREATE TABLE ai_request_dedupe (
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  dedupe_key text NOT NULL,
  feature text NOT NULL,
  status text NOT NULL,
  response_json text,
  created_at integer NOT NULL,
  PRIMARY KEY (user_id, dedupe_key)
);
--> statement-breakpoint
CREATE INDEX ai_request_dedupe_created_idx ON ai_request_dedupe (created_at);
