-- AMI-216: AdminOps RPC for the admin console (Worker mirra-admin, repo mirra-web). Additive only.
-- 1. Single-use nonces for signed admin actor tokens (one atomic INSERT ... ON CONFLICT DO NOTHING per call).
CREATE TABLE admin_rpc_nonces (
  nonce text PRIMARY KEY NOT NULL,
  expires_at integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX admin_rpc_nonces_expires_idx ON admin_rpc_nonces (expires_at);
--> statement-breakpoint
-- 2. Admin-given credits for the period. Sits ON TOP of the absolute monthly ceiling (a grant that the
--    ceiling swallowed would be a no-op). Default 0, so every existing row keeps its current cap.
ALTER TABLE ai_credit_periods ADD COLUMN admin_bonus integer NOT NULL DEFAULT 0;
