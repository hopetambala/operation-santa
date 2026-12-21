import React, {useState} from 'react';
import {clock, duration, needsReason, plural, routeStats, type Route} from './model';
import {changeLength, combineOptions, splitOptions} from './route-length';
import {Button, Field, Modal, type Ctx} from './ui';

export function RouteLengthSheet({ctx, route, close}: {ctx: Ctx; route: Route; close: () => void}) {
  const {s} = ctx;
  const joining = !!route.short;
  const [index, setIndex] = useState(0);
  const options = React.useMemo(() => joining ? combineOptions(s, route) : splitOptions(s, route), [s, route, joining]);
  const edit = options[index];
  function preview(r: Route) {
    const stats = routeStats(r, s);
    const team = s.teams.find(t => t.id === r.team);
    return <div className="trip-preview" key={r.number}>
      <strong>{r.label} · {team?.name || 'No team yet'}</strong>
      <span>{plural(stats.places, 'stop')} · {stats.total < 59.5 ? Math.round(stats.total) + ' min' : duration(stats.total)} · Back at {clock(stats.finish)}</span>
    </div>;
  }
  function submit() {
    if (!edit) return;
    const choice = joining ? edit.second.number : edit.first.ids.length;
    close();
    ctx.withReason(reason => ctx.update(d => {
      const result = changeLength(d, route.number, choice, reason);
      ctx.selectRoute(result.number);
      ctx.setToast(joining ? `${edit.second.label} combined with ${route.label}.` :
        `${route.label} and ${result.label} are now short routes.`);
    }), needsReason(s, [route.number]));
  }
  return <Modal title={joining ? `Combine with ${route.label}` : `Split ${route.label} into two short routes`} onClose={close}>
    {!edit ? <p>{joining
      ? 'No other short route fits. Check return times, locks, pins and printed packets.'
      : 'No split fits. Check pinned stops, return times and the 150-route limit.'}</p> :
      <form onSubmit={e => {e.preventDefault(); if (!joining) submit();}}>
        <Field label={joining ? 'Add stops from' : 'Split after'}>
          <select value={index} onChange={e => setIndex(Number(e.target.value))}>
            {options.map(({first, second}, i) => <option key={i} value={i}>{joining
              ? second.label + ' · ' + (s.teams.find(t => t.id === second.team)?.name || 'No team yet')
              : 'Stop ' + routeStats(first, s).places + (i === 0 ? ' · Recommended' : '')}</option>)}
          </select>
        </Field>
        <div aria-live="polite">{joining ? preview(edit.combined) : <>{preview(edit.first)}{preview(edit.second)}</>}</div>
        {joining && <p>{edit.second.label} will be removed.</p>}
        <div className="form-footer"><Button onClick={close}>Cancel</Button>{joining ? <Button danger onClick={submit}>Combine routes</Button> : <Button primary>Split route</Button>}</div>
      </form>}
  </Modal>;
}
