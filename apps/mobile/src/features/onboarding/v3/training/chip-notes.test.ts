import assert from "node:assert/strict";
import { test } from "node:test";

import {
  AVOID_MAX,
  avoidTypedRoom,
  hasAvoidWord,
  hasNotePhrase,
  setAvoidTyped,
  setNoteTyped,
  splitAvoid,
  splitNotes,
  toggleAvoidWord,
  toggleNotePhrase,
} from "./chip-notes";

const PHRASES = ["Desk job.", "On my feet.", "Night shifts.", "Old injury."];
const WORDS = ["shellfish", "peanuts", "tree nuts", "pork", "beef"];

test("lifestyle: a chip adds exactly its phrase, chips first in chip order", () => {
  let notes = toggleNotePhrase("", "Old injury.", PHRASES);
  assert.equal(notes, "Old injury.");
  notes = toggleNotePhrase(notes, "Desk job.", PHRASES);
  assert.equal(notes, "Desk job. Old injury.");
  assert.ok(hasNotePhrase(notes, "Desk job.", PHRASES));
  assert.equal(toggleNotePhrase(notes, "Desk job.", PHRASES), "Old injury.");
});

test("lifestyle: typed text is never overwritten by chips", () => {
  let notes = setNoteTyped("", PHRASES, "Bad left knee");
  notes = toggleNotePhrase(notes, "Night shifts.", PHRASES);
  assert.equal(notes, "Night shifts. Bad left knee");
  notes = toggleNotePhrase(notes, "Night shifts.", PHRASES);
  assert.equal(notes, "Bad left knee");
  assert.equal(splitNotes("Desk job. I swim", PHRASES).typed, "I swim");
});

test("lifestyle: trailing space survives live typing; a phrase inside a word is not a chip", () => {
  const notes = setNoteTyped("Desk job.", PHRASES, "Bad ");
  assert.equal(notes, "Desk job. Bad ");
  assert.equal(splitNotes(notes, PHRASES).typed, "Bad ");
  assert.deepEqual(splitNotes("Desk job.s", PHRASES).picked, []);
});

test("lifestyle: legacy notes with a phrase mid-text still parse", () => {
  const s = splitNotes("I travel a lot. Desk job. Love hikes", PHRASES);
  assert.deepEqual(s.picked, ["Desk job."]);
  assert.equal(s.typed, "I travel a lot. Love hikes");
});

test("avoid: chips build the comma list, case-insensitive, chip order", () => {
  let foods = toggleAvoidWord("", "pork", WORDS);
  foods = toggleAvoidWord(foods, "peanuts", WORDS);
  assert.equal(foods, "peanuts, pork");
  assert.ok(hasAvoidWord("Peanuts, Pork", "pork", WORDS));
  assert.equal(toggleAvoidWord(foods, "peanuts", WORDS), "pork");
});

test("avoid: Other text is kept when chips change, and a typed duplicate is absorbed", () => {
  let foods = setAvoidTyped("peanuts", WORDS, "kiwi, beef");
  assert.equal(foods, "peanuts, kiwi, beef");
  assert.deepEqual(splitAvoid(foods, WORDS), { picked: ["peanuts"], typed: "kiwi, beef" });
  foods = toggleAvoidWord(foods, "beef", WORDS);
  assert.equal(foods, "peanuts, beef, kiwi");
  foods = toggleAvoidWord(foods, "shellfish", WORDS);
  assert.equal(foods, "shellfish, peanuts, beef, kiwi");
  assert.equal(setAvoidTyped(foods, WORDS, ""), "shellfish, peanuts, beef");
});

test("avoid: live typing keeps a trailing comma; room keeps the total within 200", () => {
  const foods = setAvoidTyped("pork", WORDS, "kiwi, ");
  assert.equal(foods, "pork, kiwi, ");
  assert.equal(splitAvoid(foods, WORDS).typed, "kiwi, ");
  assert.equal(avoidTypedRoom("pork", WORDS), AVOID_MAX - "pork, ".length);
  assert.equal(avoidTypedRoom("", WORDS), AVOID_MAX);
});
