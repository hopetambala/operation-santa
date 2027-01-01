import {useEffect, useMemo, useRef, useState} from 'react';
import {Minus, Plus, Maximize2} from 'lucide-react';
import {assignTeam, clock, duration, mins, needsReason, nextTrip, plural} from './model';
import {type Ctx, Button, PageActions, errText, usePaneTop} from './ui';
import {StreetLayer} from './StreetLayer';
import {saveFile} from './native';
import {
  assignmentRoutes,
  assignmentIssue,
  routeMix,
  routeMatches,
  routeNumber,
  type Assignment,
  type Filter,
} from './assignment-map';
import {assignmentLayout} from './assignment-layout';
import './assignment-map.css';

function MapPanel({
  ctx,
  rows,
  visible,
  selected,
  open,
}: {
  ctx: Ctx;
  rows: Assignment[];
  visible: Assignment[];
  selected?: Assignment;
  open: (n?: number) => void;
}) {
  const pane = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [bounds, resize] = useState([720, 540]);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) =>
      resize([Math.floor(e.contentRect.width), Math.floor(e.contentRect.height)])
    );
    ro.observe(pane.current!);
    return () => ro.disconnect();
  }, []);
  const min = selected ? 240 : Math.ceil(Math.sqrt(rows.length + 5)) * 34;
  const w = Math.round(Math.max(min, bounds[0]) * zoom),
    h = Math.round(Math.max(min, bounds[1]) * zoom);
  const view = useMemo(
    () => assignmentLayout(ctx.s, rows, w, h, 34, selected),
    [ctx.s, rows, w, h, selected]
  );
  const path = selected?.line.map((p) => view.pixel(p).join(',')).join(' ');
  const [dx, dy] = view.depot;
  function scale(next: number) {
    const el = pane.current!;
    const x = ((el.scrollLeft + el.clientWidth / 2) * next) / zoom - el.clientWidth / 2;
    const y = ((el.scrollTop + el.clientHeight / 2) * next) / zoom - el.clientHeight / 2;
    setZoom(next);
    requestAnimationFrame(() => el.scrollTo(Math.max(0, x), Math.max(0, y)));
  }
  const pins = view.pins.filter((p) => visible.includes(p.route));
  return (
    <section className="route-map assignment-chart">
      <div className="assignment-bar">
        {selected ? (
          <>
            <Button onClick={() => open()}>All routes</Button>
            <strong>
              Route {routeNumber(selected.number)} · {selected.kind}
            </strong>
          </>
        ) : (
          <strong>{routeMix(visible.filter((r) => !r.problem))}</strong>
        )}
        <div className="assignment-zoom">
          <button
            className="btn"
            aria-label="Zoom out"
            disabled={zoom === 1}
            onClick={() => scale(zoom - 0.5)}
          >
            <Minus size={15} />
          </button>
          <button className="btn" aria-label="Zoom in" disabled={zoom >= 3} onClick={() => scale(zoom + 0.5)}>
            <Plus size={15} />
          </button>
          <button className="btn" aria-label={selected ? 'Fit route' : 'Fit map'} onClick={() => scale(1)}>
            <Maximize2 size={15} />
          </button>
        </div>
      </div>
      <div className="assignment-scroll" ref={pane} tabIndex={zoom > 1 ? 0 : -1}>
        <div style={{width: w, height: h, position: 'relative'}}>
          <StreetLayer proj={view.proj} area={view.area} />
          <svg
            width={w}
            height={h}
            role="img"
            aria-label={
              selected ? 'Saved round trip from the North Pole and back' : 'Approximate route centers'
            }
          >
            {path ? (
              <g fill="none" strokeLinejoin="round" strokeLinecap="round">
                <polyline points={path} stroke="var(--tk-dlite-semantic-color-marker-paper)" strokeWidth="7" />
                <polyline
                  className="saved-drive"
                  data-route={selected!.number}
                  points={path}
                  stroke="var(--tk-dlite-semantic-color-assignment-line)"
                  strokeWidth="4"
                />
              </g>
            ) : (
              pins.map(({at: [x, y], center: [a, b], route}) => (
                <line
                  key={route.number}
                  stroke="var(--street-text)"
                  strokeOpacity=".6"
                  x1={x}
                  y1={y}
                  x2={a}
                  y2={b}
                />
              ))
            )}
          </svg>
          <span className="assignment-star" style={{left: dx, top: dy}} aria-label="North Pole">
            ★
          </span>
          {pins.map(({at: [x, y], route: r}) => (
            <button
              key={r.number}
              className={'assignment-pin ' + r.kind}
              data-map-route={r.number}
              style={{left: x, top: y}}
              aria-label={'Route ' + routeNumber(r.number) + ', ' + r.kind + ', ' + (r.team || 'open')}
              title={r.team || 'Open'}
              onClick={() => open(r.number)}
            >
              {routeNumber(r.number)}
              {r.team && <sup>✓</sup>}
            </button>
          ))}
        </div>
      </div>
      <div className="assignment-key">
        <span>
          ★ North Pole · {selected ? 'Saved round trip' : 'Approximate centers · ■ Short · ✓ Assigned'}
        </span>
        <small>© OpenStreetMap contributors · ODbL</small>
      </div>
    </section>
  );
}

function Assign({ctx, row}: {ctx: Ctx; row: Assignment}) {
  const {s} = ctx,
    n = row.number;
  const route = s.routes.find((r) => r.number === n)!;
  function change(team: string) {
    ctx.withReason(
      (reason) =>
        ctx.update((d) =>
          assignTeam(
            d,
            d.routes.find((r) => r.number === n)!,
            team,
            reason
          )
        ),
      needsReason(s, [n])
    );
  }
  return (
    <div className="assignment-team">
      <strong>
        Route {routeNumber(n)} · {plural(row.stops, 'stop')} · {duration(row.minutes)}
      </strong>
      {s.teams.length ? (
        <label>
          Team{' '}
          <select
            aria-label="Assign team"
            value={route.team}
            disabled={ctx.busy}
            onChange={(e) => change(e.target.value)}
          >
            <option value="">No team yet</option>
            {s.teams.map((t) => {
              const others = s.routes
                .filter((r) => r.team === t.id && r.number !== n)
                .map((r) => routeNumber(r.number));
              const next = t.id === route.team ? undefined : nextTrip(s, route, t.id);
              const start = Math.max(next ?? 0, mins(route.start || s.settings.start));
              return (
                <option key={t.id} value={t.id}>
                  {t.name}
                  {t.spanish ? ' · ES' : ''}
                  {others.length ? ' · also ' + others.join(', ') : ''}
                  {next !== undefined ? ' · start ' + clock(start) : ''}
                  {t.backBy ? ' · back by ' + clock(mins(t.backBy)) : ''}
                  {t.backBy && start + row.minutes > mins(t.backBy) ? ' (too late)' : ''}
                </option>
              );
            })}
          </select>
        </label>
      ) : (
        <Button onClick={() => ctx.navigate('Teams')}>Add teams…</Button>
      )}
    </div>
  );
}

export function AssignmentMap({ctx}: {ctx: Ctx}) {
  const {s} = ctx;
  const rows = useMemo(() => assignmentRoutes(s), [s]);
  const pane = usePaneTop();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, search] = useState('');
  const [number, select] = useState<number>();
  const selected = rows.find((r) => r.number === number && !r.problem);
  const visible = rows.filter((r) => routeMatches(r, filter, query));
  const issue = assignmentIssue(s, rows);
  const remaining = rows.filter((r) => !r.team).length;
  function open(n?: number) {
    select(n);
    if (n !== undefined) ctx.selectRoute(n);
  }
  async function save() {
    ctx.setBusy(true);
    try {
      const {masterMapPdf} = await import('./master-map-pdf');
      if (await saveFile(await masterMapPdf(s), 'Master route map.pdf', 'application/pdf'))
        ctx.setToast('Saved the assignment sheet for ' + plural(rows.length, 'route') + '.');
    } catch (e) {
      ctx.setError(errText(e));
    } finally {
      ctx.setBusy(false);
    }
  }
  const planner = <Button onClick={() => ctx.navigate('Route planner')}>Route planner</Button>;
  if (!rows.length)
    return (
      <section className="panel">
        <h2>Plan routes first</h2>
        <p>Plan a route to see its saved drive and assign a team.</p>
        {planner}
      </section>
    );
  return (
    <>
      <PageActions>
        <Button onClick={save} primary={!remaining && !issue} disabled={ctx.busy || !!issue}>
          Save assignment sheet…
        </Button>
      </PageActions>
      {issue && (
        <div className="button-row" role="status">
          {issue} {planner}
        </div>
      )}
      <div
        className="assignment-board"
        ref={pane}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && e.target instanceof HTMLElement && !e.target.closest('select,input'))
            open();
        }}
      >
        <MapPanel key={selected?.number ?? 'all'} {...{ctx, rows, selected, visible, open}} />
        <aside className="assignment-side" aria-label="Team assignments">
          {selected ? (
            <Assign ctx={ctx} row={selected} />
          ) : (
            <h2>
              {remaining
                ? plural(remaining, 'route') + (remaining === 1 ? ' needs a team' : ' need teams')
                : 'All routes assigned'}
            </h2>
          )}
          <input
            type="search"
            aria-label="Search routes or teams"
            placeholder="Search routes or teams"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              open();
            }}
          />
          <div className="tabs" role="group" aria-label="Filter routes">
            {(['all', 'open', 'assigned', 'short'] as const).map((f) => (
              <button
                key={f}
                className={filter === f ? 'active' : ''}
                aria-pressed={filter === f}
                onClick={() => {
                  setFilter(f);
                  open();
                }}
              >
                {f[0].toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <div className="assignment-list">
            {!visible.length && <p>No matching routes.</p>}
            {visible.map((r) => (
              <button
                key={r.number}
                data-list-route={r.number}
                disabled={!!r.problem}
                aria-pressed={selected?.number === r.number}
                onClick={() => open(r.number)}
              >
                <strong>{routeNumber(r.number)}</strong>
                <span>
                  {r.kind === 'short' ? 'Short · ' : r.kind === 'special' ? 'Special · ' : ''}
                  {r.team || 'Open'}
                  <small>{r.problem || plural(r.stops, 'stop') + ' · ' + duration(r.minutes)}</small>
                </span>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </>
  );
}
