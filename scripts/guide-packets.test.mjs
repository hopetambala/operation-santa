import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { sortingPlan } from "../apps/desktop/src/sorting";
import { Pickup } from "../site/_demo/demo";
import { Sorting } from "../site/_demo/sorting";
import { acceptImport, confirmAddress, plan, sample } from "../site/_demo/season";

const imported = acceptImport(sample());
const render = (component, props) => renderToStaticMarkup(React.createElement(component, props));
const sorting = (season) => render(Sorting, { season, plan: sortingPlan(season), packed: new Set() });

describe("sample season handouts", () => {
  it("offers the committee packet before routing and keeps it out of volunteer sheets", () => {
    const preview = render(Pickup, { season: imported });
    expect(preview).toContain("Pickup packet PDF · 2 families");
    expect(preview).toContain("Pickup · #018");
    expect(preview).toContain("Notes from the parent");
    expect(sorting(imported)).toContain("Toy demand · 39 children");
    expect(sorting(imported)).toContain("Toy categories PDF");
    const delivery = sorting(plan(confirmAddress(imported), 3));
    expect(delivery).toContain("Priority 1");
    expect(delivery).toContain("Pack 2 toys, a stocking stuffer, and an age-appropriate book per child.");
    expect(delivery).toContain("Ready deliveries");
    expect(delivery).toContain("QA checklist PDF");
    expect(delivery).toContain("A blank priority counts as 3.");
    expect(delivery).toContain("One family is missing");
    expect(delivery).not.toContain("Pickup packet PDF");
    expect(delivery).not.toContain("555-0100");
  });
});

it("keeps the published walkthrough captions continuous and nonempty", async () => {
  const { readFileSync } = await import("node:fs");
  const read = (file) => readFileSync(new URL("../site/" + file, import.meta.url), "utf8");
  const home = read("_layouts/volunteer-home.html");
  const [, track] = home.match(/'\/(assets\/videos\/[^']+\.vtt)'/);
  const [header, ...cues] = read(track).trim().split(/\r?\n\r?\n/);
  expect(header).toBe("WEBVTT");
  let previous = "00:00:00.000";
  for (const cue of cues) {
    const [timing, ...lines] = cue.split(/\r?\n/);
    const [from, to] = timing.split(" --> ");
    expect(from).toBe(previous);
    expect(to > from).toBe(true);
    expect(lines.join(" ").trim()).not.toBe("");
    previous = to;
  }
  expect(previous.slice(3, 8).replace(/^0/, "")).toBe(home.match(/Watch the tour <span>([\d:]+)/)[1]);
});
