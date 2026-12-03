import assert from "node:assert/strict";
import { test } from "node:test";

import { dockZone, hitSlopFor, screenLayout } from "./layout-model";

const notch = { top: 59, bottom: 34 };
const se = { top: 20, bottom: 0 };

test("plain screen: body clears the home indicator", () => {
  const l = screenLayout({ insets: notch, hasHeader: false, hasFooter: false, dock: false });
  assert.equal(l.topPad, 59);
  assert.equal(l.bodyTop, 20);
  assert.equal(l.bodyBottom, 34 + 24);
  assert.equal(l.footerBottom, 0);
});

test("no home indicator (iPhone SE): bottom never drops under 16", () => {
  const l = screenLayout({ insets: se, hasHeader: false, hasFooter: true, dock: false });
  assert.equal(l.footerBottom, 16);
  assert.equal(l.bodyBottom, 24);
});

test("tab screen: body clears the floating dock", () => {
  const l = screenLayout({ insets: notch, hasHeader: false, hasFooter: false, dock: true });
  assert.equal(l.bodyBottom, 96 + 34);
});

test("tab screen with sticky CTA: footer sits above the dock, body ends at the footer", () => {
  const l = screenLayout({ insets: notch, hasHeader: true, hasFooter: true, dock: true });
  assert.equal(l.bodyTop, 0);
  assert.equal(l.bodyBottom, 24);
  assert.equal(l.footerBottom, 96 + 34);
});

test("bad insets are treated as zero", () => {
  const l = screenLayout({ insets: { top: Number.NaN, bottom: -4 }, hasHeader: false, hasFooter: true, dock: false });
  assert.equal(l.topPad, 0);
  assert.equal(l.footerBottom, 16);
});

test("hitSlopFor: grows small controls to 44 pt, leaves big ones alone", () => {
  assert.equal(hitSlopFor(44), 0);
  assert.equal(hitSlopFor(56), 0);
  assert.equal(hitSlopFor(36), 4);
  assert.equal(hitSlopFor(31), 7);
  assert.equal(hitSlopFor(0), 0);
});

test("dock in flow: the screen adds no dock clearance, the dock row owns the bottom", () => {
  const body = screenLayout({ insets: notch, hasHeader: false, hasFooter: false, dock: true, dockInFlow: true });
  assert.equal(body.bodyBottom, 24);
  assert.equal(body.footerBottom, 0);
  const withFooter = screenLayout({ insets: notch, hasHeader: true, hasFooter: true, dock: true, dockInFlow: true });
  assert.equal(withFooter.bodyBottom, 24);
  assert.equal(withFooter.footerBottom, 12);
});

test("dockInFlow is ignored on a screen without the dock", () => {
  const l = screenLayout({ insets: notch, hasHeader: false, hasFooter: true, dock: false, dockInFlow: true });
  assert.equal(l.footerBottom, 34);
});

test("dockZone: pill + gaps, never under the home indicator", () => {
  assert.deepEqual(dockZone(notch), { height: 12 + 64 + 34, padBottom: 34, padTop: 12 });
  assert.deepEqual(dockZone(se), { height: 12 + 64 + 20, padBottom: 20, padTop: 12 });
  assert.equal(dockZone({ top: 0, bottom: Number.NaN }).padBottom, 20);
});
