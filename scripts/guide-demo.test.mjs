import { describe, expect, it } from "vitest";
import { checks, family, letterOf, needsLook, reviewQueue, routeStats } from "../apps/desktop/src/model";
import { demand, groups, sortingPlan } from "../apps/desktop/src/sorting";
import { acceptImport, approveLetter, confirmAddress, sample, plan, reorder } from "../site/_demo/season";

describe("public sample season", () => {
  const preview = sample();
  const imported = acceptImport(preview);
  const ready = confirmAddress(imported);
  const flagged = ready.families
    .flatMap((f) => f.children)
    .filter((c) => needsLook(c, ready.settings.letterLimit));
  const approved = approveLetter(ready, flagged[0].id);

  it("keeps practice edits separate and supports pickup and demand before routing", () => {
    expect(preview.imports).toHaveLength(0);
    expect(imported.imports).toHaveLength(1);
    expect(reviewQueue(imported)).toHaveLength(1);
    const [pending] = reviewQueue(imported);
    expect(family(imported, pending.id)).toBe(pending);
    expect(() => plan(imported, 3)).toThrow(/Confirm the address/);
    expect(reviewQueue(ready)).toHaveLength(0);
    const before = sortingPlan(imported);
    expect(before.batches.pickup).toHaveLength(2);
    expect(before.batches.assigned).toHaveLength(13);
    expect(new Set(before.waiting)).toEqual(new Set(before.batches.assigned));
    expect(demand(before.wishing).children).toBe(39);
    expect(flagged).toHaveLength(1);
    expect(letterOf(flagged[0])).toContain("555-0100");
    const draft = plan(ready, 3);
    expect(sortingPlan(draft).skipped).toHaveLength(1);
    expect(draft.routes.flatMap((route) => checks(route, draft).errors)).toHaveLength(1);
    expect(
      approved.families
        .flatMap((f) => f.children)
        .map(letterOf)
        .join(" "),
    ).not.toContain("555-0100");
  });

  it("uses only fictional families and plans all home deliveries on local roads", () => {
    const original = approved;
    expect(original.demo).toBe(true);
    expect(original.families).toHaveLength(16);
    for (const f of original.families) {
      expect(f.geoSource).toBe("demo");
      expect(f.email).toMatch(/@example\.invalid$/);
    }
    for (const count of [2, 3, 4, 5]) {
      const s = plan(original, count);
      expect(s.routes).toHaveLength(count);
      expect(s.routes.flatMap((r) => r.ids).sort()).toEqual(
        s.families
          .filter((f) => f.mode === "home")
          .map((f) => f.id)
          .sort(),
      );
      expect(sortingPlan(s).bags.size).toBe(s.families.length);
      const { batches } = sortingPlan(s);
      expect(batches.assigned).toEqual(groups.flatMap((group) => batches[group]));
      expect(batches.unassigned).toHaveLength(0);
      expect(batches["3"].some((f) => !f.raw.Priority)).toBe(true);
      for (const route of s.routes) {
        expect(checks(route, s).errors).toEqual([]);
        expect(route.road?.legs.length).toBe(route.ids.length + 1);
        expect(routeStats(route, s).total).toBeLessThanOrEqual(195);
      }
    }
  });
  it("updates the map, letter and bag numbers while preserving reset state", () => {
    const original = plan(approved, 3);
    const id = original.routes[0].ids[0];
    const next = reorder(original, 0, id, 1);
    expect(next.routes[0].ids[1]).toBe(id);
    expect(next.routes[0].road?.key).not.toBe(original.routes[0].road?.key);
    expect(sortingPlan(next).bags.get(id)).toMatchObject({
      title: "Route 2 – Stop 2",
      letter: "Route 02 · Stop 2",
    });
    expect(original.routes[0].ids[0]).toBe(id);
    expect(sortingPlan(original).bags.get(id)?.title).toBe("Route 2 – Stop 1");
  });
});
