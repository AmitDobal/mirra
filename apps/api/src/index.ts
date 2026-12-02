import { createApp } from "./app";
import type { MirraEnv } from "./env";

const app = createApp();

export default {
  fetch: (request: Request, env: MirraEnv, ctx: ExecutionContext) =>
    app.fetch(request, env, ctx),
};

// AMI-216: AdminOps RPC for the admin console (service binding only, never public).
export { AdminOps } from "./admin-ops/entrypoint";
