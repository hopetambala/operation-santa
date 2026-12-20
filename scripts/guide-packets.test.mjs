import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { sortingPlan, PACKING } from "../apps/desktop/src/sorting";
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
    const delivery = sorting(plan(confirmAddress(imported), 3));
    expect(delivery).toContain(PACKING);
    expect(delivery).toContain("Ready deliveries");
    expect(delivery).toContain("One family is missing");
    expect(delivery).not.toContain("Pickup packet PDF");
    expect(delivery).not.toContain("555-0100");
  });
});
