import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowDown, ArrowUp, RotateCcw, X } from "lucide-react";
import { clock, colors, duration, letterOf, plural, routeStats } from "../../apps/desktop/src/model";
import { routeMap } from "../../apps/desktop/src/packet-map";
import { sortingPlan, wish } from "../../apps/desktop/src/sorting";
import { plan, reorder, sample } from "./season";

const modes = ["Routes", "Mail merge", "Toy sorting"] as const;

export function start(container: HTMLElement, close: () => void) {
  const initial = sample();
  const root = createRoot(container);
  function Demo() {
    const [season, setSeason] = useState(initial);
    const [index, setIndex] = useState(0);
    const [position, setPosition] = useState(0);
    const [view, setView] = useState<(typeof modes)[number]>("Routes");
    const [message, setMessage] = useState("");
    const [packed, setPacked] = useState(new Set<string>());
    const route = season.routes[index];
    const stats = routeStats(route, season);
    const { f } = stats.stops[position];
    const map = useMemo(() => routeMap(route, season, 1100, 575), [route, season]);
    const sorting = useMemo(() => sortingPlan(season), [season]);
    const routeMode = view === "Routes";
    function reset() {
      setSeason(initial);
      setIndex(0);
      setPosition(0);
      setView("Routes");
      setPacked(new Set());
      setMessage("Sample season reset.");
    }
    function changeTeams(count: number) {
      try {
        const next = plan(season, count);
        setSeason(next);
        setIndex(0);
        setPosition(0);
        setView("Routes");
        setMessage(next.routes.length + " routes planned for " + season.families.length + " families.");
      } catch {
        setMessage("Could not re-plan. Your previous routes are unchanged.");
      }
    }
    function shift(direction: 1 | -1) {
      setSeason(reorder(season, index, f.id, direction));
      setPosition(position + direction);
      setMessage(f.name + " moved to stop " + (position + direction + 1) + ".");
    }
    return (
      <>
        <div className="sample-heading">
          <strong>Sample season</strong>
          <span>{season.families.length} fictional families. Changes stay in this tab.</span>
          <button onClick={reset}>
            <RotateCcw />
            Reset
          </button>
          <button
            aria-label="Close demo"
            onClick={() => {
              root.unmount();
              close();
            }}
          >
            <X />
          </button>
        </div>
        <div className="sample-tools">
          <div role="group" aria-label="Demo views">
            {modes.map((mode) => (
              <button
                aria-pressed={view === mode}
                key={mode}
                onClick={() => {
                  setView(mode);
                  setMessage("");
                }}
              >
                {mode}
              </button>
            ))}
          </div>
          <label>
            Plan for{" "}
            <select value={season.settings.fleet} onChange={(e) => changeTeams(Number(e.target.value))}>
              {[2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} teams
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="sample-grid">
          <div role="group" aria-label="Routes" className="sample-list">
            {season.routes.map((r, i) => {
              const info = routeStats(r, season);
              return (
                <button
                  key={r.number}
                  aria-pressed={i === index}
                  onClick={() => {
                    setIndex(i);
                    setPosition(0);
                    setMessage("");
                  }}
                >
                  <strong>
                    <i style={{ background: colors[i] }} />
                    {r.label}
                  </strong>
                  <span>
                    {plural(info.places, "stop")} · {duration(info.total)}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="sample-main">
            {routeMode ? (
              <>
                <div className="sample-info">
                  <strong>
                    {route.label} · {plural(stats.places, "stop")}
                  </strong>
                  <span>
                    {stats.miles.toFixed(1)} mi · Est. return {clock(stats.finish)}
                  </span>
                </div>
                {map && (
                  <img
                    className="sample-map"
                    src={map}
                    alt={
                      route.label +
                      " from the North Pole to " +
                      stats.stops.map((stop) => stop.f.street).join(", ") +
                      " and back"
                    }
                  />
                )}
                <div className="map-credit">
                  NP = North Pole{" "}
                  <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
                </div>
              </>
            ) : (
              <article className="sheet">
                <strong>
                  {view === "Mail merge" ? sorting.bags.get(f.id)?.letter : sorting.bags.get(f.id)?.title}
                </strong>
                {view === "Mail merge" ? (
                  <>
                    <h3>{f.name} family</h3>
                    <p>
                      {f.street}, {f.city}
                    </p>
                    {f.children.map((child) => (
                      <section key={child.id}>
                        <b>
                          {child.name} · Age {child.age} · {child.first}
                        </b>
                        <p className="letter-copy">{letterOf(child)}</p>
                      </section>
                    ))}
                  </>
                ) : (
                  <>
                    <h3>Volunteer wish list</h3>
                    {f.children.map((child, i) => {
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
                            Child {i + 1} · Ages {item.age}
                            <br />
                            <b>{item.first}</b> or {item.second}
                          </span>
                        </label>
                      );
                    })}
                    <p>
                      {f.children.filter((c) => packed.has(c.id)).length} of{" "}
                      {plural(f.children.length, "gift")} packed
                    </p>
                  </>
                )}
              </article>
            )}
            <div className="stop-tools">
              <label>
                Stop{" "}
                <select
                  value={position}
                  onChange={(e) => {
                    setPosition(Number(e.target.value));
                    setMessage("");
                  }}
                >
                  {stats.stops.map(({ stopLabel, f }, i) => (
                    <option key={f.id} value={i}>
                      {stopLabel}
                      {view === "Toy sorting" ? "" : " · " + f.name}
                    </option>
                  ))}
                </select>
              </label>
              {routeMode && (
                <>
                  <button aria-label="Move stop earlier" disabled={position === 0} onClick={() => shift(-1)}>
                    <ArrowUp />
                  </button>
                  <button
                    aria-label="Move stop later"
                    disabled={position === stats.stops.length - 1}
                    onClick={() => shift(1)}
                  >
                    <ArrowDown />
                  </button>
                </>
              )}
              <button
                className="next"
                onClick={() => {
                  setView(modes[(modes.indexOf(view) + 1) % modes.length]);
                  setMessage("");
                }}
              >
                {routeMode ? "View letters" : view === "Mail merge" ? "Sort toys" : "Back to routes"}
              </button>
            </div>
            <p role="status">
              {message ||
                (routeMode
                  ? "Change the team count to re-plan, or move a stop with the arrows."
                  : view === "Mail merge"
                    ? "Choose another stop to preview its letter page."
                    : "Check off a gift as you pack it.")}
            </p>
          </div>
        </div>
      </>
    );
  }
  root.render(<Demo />);
}
