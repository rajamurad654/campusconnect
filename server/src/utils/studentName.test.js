import test from "node:test";
import assert from "node:assert/strict";
import { namesMatch } from "./studentName.js";

test("matches the same full name despite casing and extra whitespace", () => {
  assert.equal(namesMatch("  Raja   Murad Fareed ", "Raja Murad Fareed"), true);
});

test("does not match a different name for the same MIS ID", () => {
  assert.equal(namesMatch("Ali Khan", "Raja Murad Fareed"), false);
});
