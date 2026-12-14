import test from "node:test";
import assert from "node:assert/strict";
import {
  euro,
  localDemo,
  priority,
  score,
  seed,
  template,
  today,
} from "../app/model.ts";
test("scheduled dates override inactivity but never reopen a closed deal", () => {
  const [lead] = seed();
  assert.equal(priority(lead, 7), true);
  assert.equal(priority({ ...lead, due: "2099-01-01" }, 7), false);
  assert.equal(priority({ ...lead, due: today() }, 21), true);
  for (const stage of ["Lost", "Won"])
    assert.equal(priority({ ...lead, stage }, 7), false);
});
test("scores are bounded and suggestions use the objection", () => {
  const leads = seed();
  assert.ok(leads.every((l) => score(l) >= 0 && score(l) <= 99));
  assert.match(template(leads[0]), /pricing/);
});
test("Greek demo identity and EUR", () => {
  const sample = seed();
  assert.equal(new Set(sample.map((a) => a.name)).size, 48);
  assert.equal(euro(18500).replace(/\s/g, " "), "18.500,00 €");
  assert.match(template(sample[0]), /^Hi Giorgos,[\s\S]*Athanasiadis Andreas$/);
  const old = { ...sample[0], name: "Olivia Bennett" };
  assert.equal(localDemo([old])[0].name, sample[0].name);
  assert.equal(localDemo([{ ...old, draft: "saved" }])[0].name, old.name);
});
