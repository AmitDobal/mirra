import assert from "node:assert/strict";
import { test } from "node:test";

import { focusLabel } from "./focus-label";

test("focusLabel maps split ids to names", () => {
  assert.equal(focusLabel("full"), "Full body");
  assert.equal(focusLabel("push"), "Push");
  assert.equal(focusLabel("glutes"), "Glutes");
  assert.equal(focusLabel("5 exercises"), "5 exercises");
  assert.equal(focusLabel(null), null);
  assert.equal(focusLabel("  "), null);
});
