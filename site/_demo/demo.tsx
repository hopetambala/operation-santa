import { familyNotes } from "../../apps/desktop/src/merge";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowDown, ArrowUp, RotateCcw, X } from "lucide-react";
import {
  address,
  clock,
  colors,
  duration,
  letterOf,
  needsLook,
  paperEntryId,
  plural,
  reviewQueue,
  routeStats,
  type Family,
  type Season,
} from "../../apps/desktop/src/model";
import { routeMap } from "../../apps/desktop/src/packet-map";
import { sortingPlan } from "../../apps/desktop/src/sorting";
import { acceptImport, approveLetter, confirmAddress, plan, reorder, sample } from "./season";
import { Sorting } from "./sorting";
import { PdfButton } from "./pdf";

const modes = ["Import", "Routes", "Mail merge"] as const;
type View = (typeof modes)[number] | "Toy sorting";

function Families({ families }: { families: Family[] }) {
  const [query, setQuery] = useState("");
  const matches = families.filter((f) =>
    [f.name, f.id, address(f)].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <input
        type="search"
        aria-label="Search sample families"
        placeholder="Find a family, address or Entry ID"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="family-list" role="region" aria-label="Sample sign-ups" tabIndex={0}>
        {matches.map((f) => (
          <div key={f.id}>
            <strong>
              {f.name} <small>#{f.id}</small>
            </strong>
            <span>{f.mode === "pickup" ? "Pickup event" : address(f)}</span>
            <span>{plural(f.children.length, "child", "children")}</span>
          </div>
        ))}
        {!matches.length && <p>No matching families.</p>}
      </div>
    </>
  );
}

function Letter({ family, title }: { family: Family; title: string }) {
  return (
    <article className="sheet">
      <strong>{title}</strong>
      <h3>{family.name} family</h3>
      <p>{address(family)}</p>
      {familyNotes(family, family.mode === "home").map(({ title, lines }) => (
        <section key={title}>
          <b>{title}</b>
          {lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </section>
      ))}
      {family.children.map((child) => (
        <section key={child.id}>
          <b>
            {child.name} · Age {child.age} · First choice: {child.first || "—"} · Second choice:{" "}
            {child.second || "—"}
          </b>
          <p className="letter-copy">{letterOf(child)}</p>
        </section>
      ))}
    </article>
  );
}

export function Pickup({ season }: { season: Season }) {
  // Both fictional pickup families are ready at import. Use check-in order.
  const families = sortingPlan(season).batches.pickup;
  const [index, setIndex] = useState(0);
  const family = families[index];
  return (
    <div className="sample-main">
      <div className="stop-tools">
        <label>
          Pickup event
          <select value={index} onChange={(e) => setIndex(Number(e.target.value))}>
            {families.map((f, i) => (
              <option key={f.id} value={i}>
                {f.name} · #{paperEntryId(f)}
              </option>
            ))}
          </select>
        </label>
        <PdfButton season={season} pickup={families.length} />
      </div>
      <p role="status">
        The pickup packet includes check-in, letters and labels. Keep it with the committee.
      </p>
      <Letter family={family} title={"Pickup · #" + paperEntryId(family)} />
    </div>
  );
}

function AddressMap({ season, family }: { season: Season; family: Family }) {
  const map = useMemo(
    () =>
      routeMap(
        {
          label: "Suggested pin",
          number: 1,
          ids: [family.id],
          locked: false,
          team: "",
          kind: "normal",
          pinned: [],
        },
        season,
        960,
        350,
      ),
    [season, family],
  );
  return (
    map && (
      <div className="address-map">
        <img
          className="sample-map"
          src={map}
          alt={"Suggested pin for " + family.street + " relative to the North Pole"}
        />
        <div className="map-credit">
          1 = suggested pin · NP = North Pole{" "}
          <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
        </div>
      </div>
    )
  );
}

function MapPreview({ season, index }: { season: Season; index: number }) {
  const route = season.routes[index];
  const stats = routeStats(route, season);
  const map = useMemo(() => routeMap(route, season, 1100, 510), [route, season]);
  return (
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
        NP = North Pole <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
      </div>
    </>
  );
}

export function start(container: HTMLElement, close: () => void, scene?: string) {
  const initial = sample();
  const root = createRoot(container);
  // A click on a preview opens that task. The main button always starts at import.
  const ready = scene && scene !== "families" && scene !== "address";
  const prepared = ready ? plan(confirmAddress(acceptImport(initial)), initial.settings.fleet) : null;
  const firstView =
    scene === "letters" ? "Mail merge" : scene === "sorting" ? "Toy sorting" : ready ? "Routes" : "Import";
  function Demo() {
    const [season, setSeason] = useState(
      () => prepared ?? (scene === "address" ? acceptImport(initial) : initial),
    );
    const [view, setView] = useState<View>(firstView);
    const [index, setIndex] = useState(scene === "comparison" ? 1 : 0);
    const [position, setPosition] = useState(0);
    const [message, setMessage] = useState("");
    const [pickup, setPickup] = useState(false);
    const [review, setReview] = useState(false);
    const [packed, setPacked] = useState(new Set<string>());
    const imported = season.imports.length > 0;
    const planned = season.routes.length > 0;
    const pending = reviewQueue(season)[0];
    const needsReview = season.families.find((f) =>
      f.children.some((c) => needsLook(c, season.settings.letterLimit)),
    );
    const flagged = needsReview?.children.find((c) => needsLook(c, season.settings.letterLimit));
    const route = season.routes[index];
    const stops = route && routeStats(route, season).stops;
    const stop = stops?.[position];
    const blocked = needsReview && route?.ids.includes(needsReview.id);
    const sorting = useMemo(() => sortingPlan(season), [season]);
    const routeMode = view === "Routes";
    const mail = view === "Mail merge" || view === "Toy sorting";
    const heading = useRef<HTMLDivElement>(null);
    const stage = review ? "review" : !imported ? "preview" : pending ? "address" : !planned ? "setup" : view;
    useEffect(() => {
      heading.current?.focus({ preventScroll: true });
      if (container.getBoundingClientRect().top < 0) container.scrollIntoView({ block: "start" });
    }, [stage, view]);
    function navigate(mode: View) {
      setView(mode);
      setPickup(false);
      setReview(false);
      setMessage("");
    }
    function selectRoute(i: number) {
      setPickup(false);
      setIndex(i);
      setPosition(0);
      setMessage("");
    }
    function reset() {
      setSeason(initial);
      selectRoute(0);
      navigate("Import");
      setPacked(new Set());
    }
    function changeTeams(count: number) {
      try {
        const next = plan(season, count);
        setSeason(next);
        selectRoute(0);
        navigate("Routes");
        setMessage(
          plural(next.routes.length, "route") +
            " planned for " +
            plural(next.routes.flatMap((r) => r.ids).length, "delivery", "deliveries") +
            ".",
        );
      } catch {
        setMessage("Could not plan these routes. Try more teams.");
      }
    }
    function shift(direction: 1 | -1) {
      setSeason(reorder(season, index, stop.f.id, direction));
      setPosition(position + direction);
      setMessage(stop.f.name + " moved to stop " + (position + direction + 1) + ".");
    }
    const teamCount = (
      <label>
        Plan for
        <select
          value={season.settings.fleet}
          onChange={(e) => {
            const fleet = Number(e.target.value);
            if (planned) changeTeams(fleet);
            else setSeason({ ...season, settings: { ...season.settings, fleet } });
          }}
        >
          {[2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n} teams
            </option>
          ))}
        </select>
      </label>
    );
    const goToRoutes = (
      <button className="next" onClick={() => navigate("Routes")}>
        Go to Routes
      </button>
    );
    const pickups = season.families.filter((f) => f.mode === "pickup").length;
    return (
      <>
        <div className="sample-heading">
          <strong>Sample season</strong>
          <span>{season.families.length} fictional families · Resets on close</span>
          <button onClick={reset}>
            <RotateCcw /> Reset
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
                aria-pressed={view === mode || (mode === "Mail merge" && mail)}
                key={mode}
                disabled={mode !== "Import" && (!imported || (mode === "Routes" && !!pending))}
                onClick={() => navigate(mode)}
              >
                {mode}
              </button>
            ))}
          </div>
          {routeMode && planned && teamCount}
          {mail && (
            <div role="group" aria-label="Mail merge pages">
              <button aria-pressed={view === "Mail merge" && !review} onClick={() => navigate("Mail merge")}>
                Letter pages
              </button>
              <button
                disabled={!flagged}
                aria-pressed={review}
                onClick={() => {
                  setView("Mail merge");
                  setReview(true);
                }}
              >
                Letter review
              </button>
              <button aria-pressed={view === "Toy sorting"} onClick={() => navigate("Toy sorting")}>
                Toy sorting
              </button>
            </div>
          )}
        </div>
        <div ref={heading} tabIndex={-1} className="sample-body" role="region" aria-label={view}>
          {view === "Import" ? (
            <div className="sample-main">
              {!imported ? (
                <>
                  <h2>Review your import</h2>
                  <p>
                    {season.families.length - pickups} home deliveries and {pickups} pickup families from the
                    sample export.
                  </p>
                  <Families families={season.families} />
                  <div className="stop-tools">
                    <button className="next" onClick={() => setSeason(acceptImport(initial))}>
                      Accept import
                    </button>
                  </div>
                </>
              ) : pending?.suggestion ? (
                <>
                  <h2>Address review · {pending.name}</h2>
                  <p>The map wasn’t sure. Compare the street and ZIP code.</p>
                  <div className="compare">
                    <section>
                      <strong>You have</strong>
                      <p>{address(pending)}</p>
                    </section>
                    <section>
                      <strong>Map found ({Math.round(pending.suggestion.confidence * 100)}% sure)</strong>
                      <p>{pending.suggestion.label}</p>
                    </section>
                  </div>
                  <AddressMap season={season} family={pending} />
                  <div className="stop-tools">
                    <button className="next" onClick={() => setSeason(confirmAddress(season))}>
                      Accept suggestion
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h2>Every address confirmed</h2>
                  <Families families={season.families} />
                  <div className="stop-tools">{goToRoutes}</div>
                </>
              )}
            </div>
          ) : view === "Toy sorting" ? (
            <Sorting
              season={season}
              plan={sorting}
              packed={packed}
              setPacked={setPacked}
              onContinue={() => {
                navigate(pending ? "Import" : planned ? "Mail merge" : "Routes");
                if (planned && flagged) setReview(true);
              }}
              onFinish={reset}
            />
          ) : view === "Mail merge" && !review && !planned ? (
            <Pickup season={season} />
          ) : !planned && !review ? (
            <div className="sample-main">
              <h2>Plan {season.families.length - pickups} deliveries</h2>
              <p>
                Teams leave the North Pole at 4 PM and return by 7:30 PM. Pickup families stay off routes.
              </p>
              <div className="stop-tools">
                {teamCount}
                <button className="next" onClick={() => changeTeams(season.settings.fleet)}>
                  Draft {season.settings.fleet} routes
                </button>
              </div>
            </div>
          ) : review && flagged ? (
            <div className="sample-main">
              <h2>Letter review · {flagged.name}</h2>
              <p>The original includes a phone number. Check the cleaned version before printing.</p>
              <div className="compare">
                <section>
                  <strong>Original letter</strong>
                  <p className="letter-copy">{flagged.letter}</p>
                </section>
                <section>
                  <strong>Cleaned letter</strong>
                  <p className="letter-copy">{flagged.clean}</p>
                </section>
              </div>
              <div className="stop-tools">
                <button onClick={() => navigate("Mail merge")}>Cancel</button>
                <button
                  className="next"
                  onClick={() => {
                    const next = approveLetter(season, flagged.id);
                    setSeason(next);
                    const i = next.routes.findIndex((r) => r.ids.includes(needsReview!.id));
                    if (i >= 0) {
                      selectRoute(i);
                      setPosition(next.routes[i].ids.indexOf(needsReview!.id));
                    } else setView("Toy sorting");
                    setReview(false);
                    setMessage("Letter approved. The packet will use the cleaned version.");
                  }}
                >
                  Looks good · next
                </button>
              </div>
            </div>
          ) : (
            <div className="sample-grid">
              <label className="route-picker">
                {routeMode ? "Route" : "Packet"}
                <select
                  value={pickup ? "pickup" : index}
                  onChange={(e) =>
                    e.target.value === "pickup" ? setPickup(true) : selectRoute(Number(e.target.value))
                  }
                >
                  {season.routes.map((r, i) => (
                    <option key={r.number} value={i}>
                      {r.label} · {duration(routeStats(r, season).total)}
                    </option>
                  ))}
                  {mail && <option value="pickup">Pickup event</option>}
                </select>
              </label>
              <div role="group" aria-label="Routes" className="sample-list">
                {season.routes.map((r, i) => {
                  const info = routeStats(r, season);
                  return (
                    <button
                      key={r.number}
                      aria-pressed={!pickup && i === index}
                      onClick={() => selectRoute(i)}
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
                {mail && (
                  <button aria-pressed={pickup} onClick={() => setPickup(true)}>
                    <strong>Pickup event</strong>
                    <span>{plural(pickups, "family", "families")}</span>
                  </button>
                )}
              </div>
              {pickup ? (
                <Pickup season={season} />
              ) : (
                <div className="sample-main">
                  <div className="stop-tools">
                    <label>
                      Stop
                      <select
                        value={position}
                        onChange={(e) => {
                          setPosition(Number(e.target.value));
                          setMessage("");
                        }}
                      >
                        {stops.map(({ stopLabel, f }, i) => (
                          <option key={f.id} value={i}>
                            {stopLabel} · {f.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    {routeMode ? (
                      <>
                        <div className="stop-arrows">
                          <button
                            aria-label="Move stop earlier"
                            disabled={position === 0}
                            onClick={() => shift(-1)}
                          >
                            <ArrowUp />
                          </button>
                          <button
                            aria-label="Move stop later"
                            disabled={position === stops.length - 1}
                            onClick={() => shift(1)}
                          >
                            <ArrowDown />
                          </button>
                        </div>
                        <button className="next" onClick={() => navigate("Mail merge")}>
                          View letters
                        </button>
                      </>
                    ) : (
                      <>
                        {!blocked && <PdfButton key={index} season={season} route={route} />}
                        {flagged ? (
                          <button className="next" onClick={() => setReview(true)}>
                            Review 1 letter
                          </button>
                        ) : (
                          <button className="next" onClick={() => navigate("Toy sorting")}>
                            Sort toys
                          </button>
                        )}
                      </>
                    )}
                  </div>
                  <p role="status">
                    {message ||
                      (routeMode
                        ? "Change the team count to re-plan, or use the arrows to move a stop."
                        : blocked
                          ? "Review the flagged letter before saving this packet."
                          : "Choose a stop to see its letter page.")}
                  </p>
                  {routeMode ? (
                    <MapPreview season={season} index={index} />
                  ) : (
                    <Letter family={stop.f} title={route.label + " · Stop " + stop.stopLabel} />
                  )}
                </div>
              )}
            </div>
          )}
          {!planned && view === "Routes" && message && <p role="alert">{message}</p>}
        </div>
      </>
    );
  }
  root.render(<Demo />);
}
