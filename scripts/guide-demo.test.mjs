import { describe, expect, it } from "vitest";
import { routeStats } from "../apps/desktop/src/model";
import { sortingPlan } from "../apps/desktop/src/sorting";
import { sample, plan, reorder } from "../site/_demo/season";

describe("public sample season", () => {
  const original = sample();
  it("uses only fictional families and plans all of them on local roads", () => {
    expect(original.demo).toBe(true);
    expect(original.families).toHaveLength(14);
    for (const f of original.families) {
      expect(f.geoSource).toBe("demo");
      expect(f.email).toMatch(/@example\.invalid$/);
    }
    for (const count of [2, 3, 4, 5]) {
      const s = plan(original, count);
      expect(s.routes).toHaveLength(count);
      expect(s.routes.flatMap((r) => r.ids).sort()).toEqual(s.families.map((f) => f.id).sort());
      expect(sortingPlan(s).bags.size).toBe(s.families.length);
      for (const route of s.routes) {
        expect(route.road?.legs.length).toBe(route.ids.length + 1);
        expect(routeStats(route, s).total).toBeLessThanOrEqual(195);
      }
    }
  });
  it("updates the map, letter and bag numbers while preserving reset state", () => {
    const id = original.routes[0].ids[0];
    const next = reorder(original, 0, id, 1);
    expect(next.routes[0].ids[1]).toBe(id);
    expect(next.routes[0].road?.key).not.toBe(original.routes[0].road?.key);
    expect(sortingPlan(next).bags.get(id)).toMatchObject({
      title: "Route 1 – Stop 2",
      letter: "Route 01 · Stop 2",
    });
    expect(original.routes[0].ids[0]).toBe(id);
    expect(sortingPlan(original).bags.get(id)?.title).toBe("Route 1 – Stop 1");
  });
});
