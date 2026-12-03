import { Hono } from "hono";
import { cors } from "hono/cors";

import type { MirraEnv } from "./env";
import { ApiError } from "./lib/errors";
import type { AuthVars } from "./middleware/auth";
import { requestIdMiddleware } from "./middleware/request-id";
import { aiRoutes } from "./routes/ai";
import { attendanceRoutes } from "./routes/attendance";
import { appleTokenRoutes } from "./routes/apple-token";
import { authRoutes } from "./routes/auth";
import { checkInRoutes } from "./routes/check-ins";
import { coachRoutes } from "./routes/coach";
import { creditsRoutes } from "./routes/credits";
import { creditsDevRoutes } from "./routes/credits-dev";
import { devAuthRoutes } from "./routes/dev-auth";
import { fuelRoutes } from "./routes/fuel";
import { healthRoutes } from "./routes/health";
import { historyRoutes } from "./routes/history";
import { insightsRoutes } from "./routes/insights";
import { mealPlanRoutes } from "./routes/meal-plan";
import { mediaRoutes } from "./routes/media";
import { meRoutes } from "./routes/me";
import { meProfileRoutes } from "./routes/me-profile";
import { notificationRoutes } from "./routes/notifications";
import { nutritionRoutes } from "./routes/nutrition";
import { onboardingRoutes } from "./routes/onboarding";
import { planRoutes } from "./routes/plans";
import { progressRoutes } from "./routes/progress";
import { recipeRoutes } from "./routes/recipe";
import { badgeRoutes } from "./routes/badges";
import { streakRoutes } from "./routes/streaks";
import { todayActionsRoutes } from "./routes/today-actions";
import { todayRoutes } from "./routes/today";
import { weightRoutes } from "./routes/weight";
import { workoutRoutes } from "./routes/workouts";
import { workoutExerciseRoutes } from "./routes/workout-exercises";
import { exerciseRoutes } from "./routes/exercises";
import { strengthRoutes } from "./routes/strength";
import { goalRoutes } from "./routes/goal";
import { subscriptionRoutes } from "./routes/subscription";
import { webhookRoutes } from "./routes/webhooks";
import { templateRoutes } from "./routes/templates";
import { templateAiRoutes } from "./routes/templates-ai";

export const createApp = () => {
  const app = new Hono<{ Bindings: MirraEnv; Variables: AuthVars }>();

  app.use("*", requestIdMiddleware);
  app.use(
    "*",
    cors({
      // Reflect origin so Expo / browser cookie flows work with credentials.
      origin: (origin) => origin || "http://127.0.0.1:8787",
      allowHeaders: [
        "Content-Type",
        "Authorization",
        "Cookie",
        "x-request-id",
        "Idempotency-Key",
        "x-mirra-user-id",
        "x-user-id",
        "x-mirra-ai-mode",
        "expo-origin",
        "If-None-Match",
      ],
      exposeHeaders: ["x-request-id", "Set-Cookie", "set-auth-token", "ETag"],
      credentials: true,
    }),
  );

  app.route("/", authRoutes);
  app.route("/", devAuthRoutes);
  app.route("/", healthRoutes);
  app.route("/", meRoutes);
  app.route("/", appleTokenRoutes);
  app.route("/", meProfileRoutes);
  app.route("/", onboardingRoutes);
  app.route("/", planRoutes);
  app.route("/", todayRoutes);
  app.route("/", todayActionsRoutes);
  app.route("/", attendanceRoutes);
  app.route("/", historyRoutes);
  app.route("/", checkInRoutes);
  app.route("/", streakRoutes);
  app.route("/", badgeRoutes);
  app.route("/", coachRoutes);
  app.route("/", fuelRoutes);
  app.route("/", nutritionRoutes);
  app.route("/", mediaRoutes);
  app.route("/", mealPlanRoutes);
  app.route("/", recipeRoutes);
  app.route("/", workoutRoutes);
  app.route("/", workoutExerciseRoutes);
  app.route("/", weightRoutes);
  app.route("/", progressRoutes);
  app.route("/", insightsRoutes);
  app.route("/", aiRoutes);
  app.route("/", creditsRoutes);
  app.route("/", creditsDevRoutes);
  app.route("/", notificationRoutes);
  app.route("/", exerciseRoutes);
  app.route("/", strengthRoutes);
  app.route("/", goalRoutes);
  app.route("/", subscriptionRoutes);
  app.route("/", webhookRoutes);
  app.route("/", templateAiRoutes);
  app.route("/", templateRoutes);

  app.onError((err, c) => {
    if (err instanceof ApiError) {
      return c.json({ error: { code: err.code, message: err.message, ...err.details } }, err.status);
    }
    console.error(err);
    return c.json({ error: { code: "internal", message: "Internal error" } }, 500);
  });

  app.notFound((c) =>
    c.json({ error: { code: "not_found", message: "Not found" } }, 404),
  );

  return app;
};

export type MirraApp = ReturnType<typeof createApp>;
