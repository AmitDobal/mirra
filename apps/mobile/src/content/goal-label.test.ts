/** AMI-230: the `recomp` goal has one label on every screen. The stored enum does not change. */
import assert from "node:assert/strict";
import { test } from "node:test";

import { goalLabel } from "../features/onboarding/services/week-reveal-map";
import { goalCopy } from "./goal";
import { goalDisplayName } from "./onboarding-flow";
import { youCopy } from "./onboarding-v3/you";
import { profileCopy } from "./profile";

test("recomp reads `Tone up` in the quiz, week reveal, Goal and You", () => {
  const labels = [
    youCopy.goal.options.recomp,
    goalDisplayName.recomp,
    goalLabel("recomp"),
    goalCopy.screen.goal.recomp,
    profileCopy.goal.recomp,
  ];
  assert.deepEqual(labels, Array(labels.length).fill("Tone up"));
});
