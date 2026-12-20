import React, { useState } from "react";
import { PARENT_NOTES } from "../../apps/desktop/src/merge";
import {
  PACKING,
  sortingName,
  ageBands,
  dayTwoPacket,
  sortingInformation,
  demand,
  groups,
  wish,
  type Batch,
  type sortingPlan,
} from "../../apps/desktop/src/sorting";
import { plural, reviewQueue, type Season } from "../../apps/desktop/src/model";
import { PdfButton } from "./pdf";

type Props = {
  season: Season;
  plan: ReturnType<typeof sortingPlan>;
  packed: Set<string>;
  setPacked: (packed: Set<string>) => void;
  onContinue: () => void;
  onFinish: () => void;
};

export function Sorting({ season, plan, packed, setPacked, onContinue, onFinish }: Props) {
  const planned = !!season.routes.length;
  const [batch, setBatch] = useState<Batch | "demand">(planned ? "assigned" : "demand");
  const [position, setPosition] = useState(0);
  const { batches, wishing, bags } = plan;
  const totals = demand(wishing);
  const counting = batch === "demand";
  const list = counting ? [] : batches[batch];
  const family = list[position];
  const bag = family && bags.get(family.id);
  const packet = family && batch !== "pickup" ? dayTwoPacket(family) : null;
  const info = family ? sortingInformation(family) : [];
  const per = season.settings.kidsPerBag;
  const count = family && Math.ceil(family.children.length / per);
  const complete = packed.size === totals.children;
  const next = list.findIndex((f) => f.children.some((c) => !packed.has(c.id)));
  const currentDone = family?.children.every((c) => packed.has(c.id));
  const waiting = plan.skipped.length > 0;
  const change = (value: typeof batch) => {
    setBatch(value);
    setPosition(0);
  };
  return (
    <div className="sample-main">
      <div className="stop-tools">
        <label>
          Show
          <select value={batch} onChange={(e) => change(e.target.value as typeof batch)}>
            <option value="demand">Toy demand counts</option>
            <option value="pickup">Day 1 · Pickup families</option>
            <option value="assigned" disabled={!planned}>
              Day 2 · Ready deliveries
            </option>
            {planned &&
              groups.map((group) => (
                <option key={group} value={group} disabled={!batches[group].length}>
                  {group === "unassigned" ? "Unassigned" : "Priority " + group}
                </option>
              ))}
          </select>
        </label>
        {!counting && (
          <label>
            Wish list
            <select value={position} onChange={(e) => setPosition(Number(e.target.value))}>
              {list.map((f, i) => (
                <option key={f.id} value={i}>
                  {bags.get(f.id)?.title}
                </option>
              ))}
            </select>
          </label>
        )}
        <PdfButton
          key={batch}
          season={season}
          batch={counting ? "pickup" : batch}
          output={counting ? "demand" : "volunteers"}
        />
      </div>
      {planned && !counting && batch !== "pickup" && waiting && (
        <p role="status">One family is missing from the delivery PDF until you review their letter.</p>
      )}
      {counting ? (
        <>
          <h2>Toy demand · {totals.children} children</h2>
          {(
            [
              ["First choices", totals.first],
              ["Second choices", totals.second],
            ] as const
          ).map(([title, rows]) => (
            <div className="counts" key={title} tabIndex={0} role="region" aria-label={title}>
              <table>
                <caption>{title} by age</caption>
                <thead>
                  <tr>
                    <th scope="col">Toy</th>
                    <th scope="col">Total</th>
                    {ageBands.map((age) => (
                      <th key={age} scope="col">
                        {age}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.label}>
                      <th scope="row">{row.label}</th>
                      <td>{row.total}</td>
                      {row.cells.map((n, i) => (
                        <td key={i}>{n || "–"}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </>
      ) : (
        bag && (
          <>
            <p>{PACKING} Check off each child as you pack.</p>
            <article className="sheet">
              {info.length > 0 && (
                <>
                  <h3>{PARENT_NOTES}</h3>
                  {info.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </>
              )}
              {packet && (
                <>
                  <b>
                    {packet.entry} · {packet.total}
                  </b>
                  {packet.questions.map((q) => (
                    <p key={q}>{q}</p>
                  ))}
                  <h3>Letters</h3>
                  {packet.letters.map((l, i) => (
                    <section key={i}>
                      <b>{l.child}</b>
                      {l.translation && <p>English translation · {l.translation}</p>}
                      <p>{l.original}</p>
                    </section>
                  ))}
                  <h3>Wish list</h3>
                </>
              )}
              {Array.from({ length: count }, (_, b) => (
                <section key={b}>
                  <b>
                    {bag.mark} · Bag {b + 1} of {count}
                  </b>
                  {family.children.slice(b * per, (b + 1) * per).map((child, i) => {
                    const item = wish(child);
                    return (
                      <label key={child.id}>
                        <input
                          type="checkbox"
                          checked={packed.has(child.id)}
                          onChange={(e) => {
                            const next = new Set(packed);
                            if (e.target.checked) next.add(child.id);
                            else next.delete(child.id);
                            setPacked(next);
                          }}
                        />
                        <span>
                          {sortingName(child, b * per + i)} · Ages {item.age}
                          <br />
                          First choice: <b>{item.first}</b> · Second choice: <b>{item.second}</b>
                        </span>
                      </label>
                    );
                  })}
                </section>
              ))}
            </article>
          </>
        )
      )}
      <div className="stop-tools">
        {!counting && (
          <p role="status">
            {complete
              ? "All sample gifts packed."
              : packed.size +
                " of " +
                plural(totals.children, "child", "children") +
                " packed across both days."}
          </p>
        )}
        {counting ? (
          <button className="next" onClick={() => change("pickup")}>
            Pack pickup bags
          </button>
        ) : complete ? (
          <button className="next" onClick={onFinish}>
            Start again
          </button>
        ) : currentDone && next !== -1 ? (
          <button className="next" onClick={() => setPosition(next)}>
            Next unpacked family
          </button>
        ) : planned && waiting && batch !== "pickup" ? (
          <button className="next" onClick={onContinue}>
            Review 1 letter
          </button>
        ) : next === -1 && !planned ? (
          <button className="next" onClick={onContinue}>
            {reviewQueue(season).length ? "Review 1 address" : "Go to Routes"}
          </button>
        ) : next === -1 ? (
          <button className="next" onClick={() => change(batch === "assigned" ? "pickup" : "assigned")}>
            {batch === "assigned" ? "Pack pickup bags" : "Pack delivery bags"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
