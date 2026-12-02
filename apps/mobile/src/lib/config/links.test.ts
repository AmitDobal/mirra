import assert from "node:assert/strict";
import { test } from "node:test";

import { buildLinks, FALLBACK_SITE_URL } from "./links.ts";

test("unset or blank site URL keeps the current operator links", () => {
  for (const input of [undefined, null, "", "   "]) {
    const l = buildLinks(input);
    assert.equal(l.siteUrl, FALLBACK_SITE_URL);
    assert.equal(l.privacyUrl, "https://adtechservices.in/privacy");
    assert.equal(l.termsUrl, "https://adtechservices.in/terms");
    assert.equal(l.supportUrl, null);
  }
});

test("site URL from env drives every link, trailing slash trimmed", () => {
  const l = buildLinks("https://site.test/");
  assert.equal(l.siteUrl, "https://site.test");
  assert.equal(l.privacyUrl, "https://site.test/privacy");
  assert.equal(l.termsUrl, "https://site.test/terms");
  assert.equal(l.supportUrl, "https://site.test/support");
});

test("non-https or malformed site URL falls back instead of shipping a broken link", () => {
  for (const input of ["http://site.test", "site.test", "https://", "javascript:alert(1)"]) {
    assert.equal(buildLinks(input).privacyUrl, "https://adtechservices.in/privacy");
  }
});
