import { heuristicTemplateGenerator } from "../adapters/heuristic-template-generator";
import { createOpenAiTemplateGenerator } from "../adapters/openai-template-generator";
import type { AppDB } from "../db";
import type { MirraEnv } from "../env";
import type { TemplateGenerator } from "../ports/template-generator";
import { resolveAiProvider } from "./ai/resolve-provider";

type FactoryOpts = { db?: AppDB; userId?: string; forceHeuristic?: boolean };

/**
 * AMI-236: provider-swappable template drafts. Routes and the plan-chat action call this only;
 * a new vendor is a new adapter + a case here (integrations.md).
 */
export const getTemplateGenerator = (env: MirraEnv, opts?: FactoryOpts): TemplateGenerator => {
  const provider = opts?.forceHeuristic ? "heuristic" : resolveAiProvider(env);
  switch (provider) {
    case "openai":
      return createOpenAiTemplateGenerator(env, opts);
    case "anthropic":
    case "workers-ai":
      console.warn(`[ai] ${provider} TemplateGenerator not implemented; heuristic`);
      return heuristicTemplateGenerator;
    case "heuristic":
    default:
      return heuristicTemplateGenerator;
  }
};
