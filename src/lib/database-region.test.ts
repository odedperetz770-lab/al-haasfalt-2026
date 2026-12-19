// 19.12.2026: every city sits in exactly one sales territory, and the Sharon cities are "השרון".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { EFFECTIVE_REGION_SQL, SHARON_CITIES, salesTerritory, normalizeTerritory, isDatabaseGrantRegion } from "./database-access.ts";
import { publicDatabaseRows } from "./database-page-data.ts";

const seed = JSON.parse(readFileSync(new URL("../data/seed_businesses.json", import.meta.url), "utf8"));

test("Kfar Saba, Hod HaSharon, Herzliya, Ra'anana and Netanya are Sharon whatever the row stored", () => {
  for (const city of ["כפר סבא", "הוד השרון", "הרצליה", "רעננה", "נתניה"]) {
    for (const stored of ["center", "מרכז", "south", "north", "shfela", "שרון", null]) {
      assert.equal(salesTerritory(city, stored), "sharon", `${city} / ${stored}`);
      assert.equal(salesTerritory(` ${city} `, stored), "sharon", `${city} with spaces`);
    }
  }
  for (const city of SHARON_CITIES) assert.equal(salesTerritory(city, "center"), "sharon", city);
});

test("stored Hebrew labels and the crawler region map to one sales territory id", () => {
  assert.equal(normalizeTerritory("מרכז"), "center");
  assert.equal(normalizeTerritory("shfela"), "center");
  assert.equal(normalizeTerritory("חיפה והקריות"), "north");
  assert.equal(normalizeTerritory("ירושלים והסביבה"), "jerusalem");
  assert.equal(normalizeTerritory("דרום"), "south");
  assert.equal(salesTerritory("תל אביב - יפו", "center"), "center");
});

test("public /database/ rows: each city has exactly one territory, and it is a known territory", () => {
  const rows = publicDatabaseRows(seed);
  const byCity = new Map<string, Set<string>>();
  for (const r of rows) {
    const city = String(r.city ?? "").trim();
    const t = String(r.territory ?? "");
    if (!city || city === "ישראל") continue; // no city: nothing to decide by
    assert.ok(isDatabaseGrantRegion(t), `unknown territory "${t}" for ${city}`);
    if (!byCity.has(city)) byCity.set(city, new Set());
    byCity.get(city)!.add(t);
  }
  const split = [...byCity].filter(([, s]) => s.size > 1).map(([c, s]) => `${c}: ${[...s].join("/")}`);
  assert.deepEqual(split, [], "cities in more than one territory");
  for (const city of ["כפר סבא", "הוד השרון", "הרצליה"]) {
    if (byCity.has(city)) assert.deepEqual([...byCity.get(city)!], ["sharon"], city);
  }
});

test("EFFECTIVE_REGION_SQL: a Sharon city is sharon whatever region the row stored; filter by region shows only its cities", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE b (city TEXT, region TEXT)");
  const ins = db.prepare("INSERT INTO b VALUES (?, ?)");
  const rows: [string, string][] = [
    ["כפר סבא", "center"], ["הוד השרון", "south"], ["הרצליה", "center"], ["נתניה", "sharon"], ["רעננה", "north"],
    ["תל אביב - יפו", "center"], ["ראשון לציון", "shfela"], ["חיפה", "north"], ["באר שבע", "south"], ["ירושלים", "jerusalem"],
  ];
  for (const r of rows) ins.run(...r);
  const of = (region: string) =>
    (db.prepare(`SELECT city FROM b WHERE ${EFFECTIVE_REGION_SQL} = ? ORDER BY city`).all(region) as { city: string }[]).map((r) => r.city);
  assert.deepEqual(of("sharon"), ["הוד השרון", "הרצליה", "כפר סבא", "נתניה", "רעננה"].sort());
  assert.deepEqual(of("center"), ["ראשון לציון", "תל אביב - יפו"].sort());
  assert.deepEqual(of("north"), ["חיפה"]);
  assert.deepEqual(of("south"), ["באר שבע"]);
  assert.deepEqual(of("jerusalem"), ["ירושלים"]);
});
