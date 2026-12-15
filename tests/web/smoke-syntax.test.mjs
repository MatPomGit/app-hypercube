import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Script } from "node:vm";

test("the browser smoke fixture has parseable inline scripts", () => {
  const html = readFileSync(new URL("./smoke.html", import.meta.url), "utf8");
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length > 0, "expected an inline smoke test");
  for (const [, source] of scripts) new Script(source, { filename: "smoke.html" });
});
