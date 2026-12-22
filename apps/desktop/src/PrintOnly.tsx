import React, {useEffect, useRef, useState} from 'react';
import {Button, Field, Modal, errText} from './ui';
import {parseImport, type ImportPreview} from './importer';
import {defaults, plural, paperEntryId, letterChecks, type Family} from './model';
import {defaultStickerCopies, validStickerCopies, maxStickerCopies, noToys, priority, groups} from './sorting';
import {StickerQuantity} from './StickerQuantity';
import {invoke, saveFile} from './native';
import {readPrior, rosterIndex, openPdf, type Report} from './prior-print';
import {
  PrintSession,
  outputs,
  blocked,
  missingChecks,
  reviewReason,
  type Job,
  type PrintOptions,
  type Preview
} from './print-session';

const count = (n: number) => plural(n, 'family', 'families');
const children = (fs: Family[]) =>
  plural(
    fs.reduce((n, f) => n + f.children.length, 0),
    'child',
    'children'
  );
const initial: PrintOptions = {
  job: 'letters',
  stickerCopies: defaultStickerCopies,
  labelFormat: defaults.labelFormat,
  labelAddress: defaults.labelAddress,
  duplex: false
};
function toggle(ids: Set<string>, id: string) {
  const next = new Set(ids);
  if (!next.delete(id)) next.add(id);
  return next;
}
type Props = {menu: React.MutableRefObject<(id: string) => void>; leave: (id: string) => void};
export function PrintOnly({menu, leave}: Props) {
  const [session] = useState(() => new PrintSession());
  const csv = useRef<HTMLInputElement>(null),
    pdfs = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<ImportPreview>();
  const [confirmed, setConfirmed] = useState(false);
  const [mode, setMode] = useState('pickup'),
    [query, setQuery] = useState(''),
    [group, setGroup] = useState('');
  const [picked, setPicked] = useState(new Set<string>());
  const [reports, setReports] = useState<Report[]>([]),
    [draft, setDraft] = useState<Report[]>();
  const [excluded, setExcluded] = useState(new Set<string>());
  const [options, setOptions] = useState(initial);
  const [busy, setBusy] = useState(''),
    [error, setError] = useState(''),
    [message, setMessage] = useState('');
  const [preview, setPreview] = useState<Preview>(),
    [review, setReview] = useState<Family>();
  const [exit, setExit] = useState('');

  useEffect(
    () => () => {
      session.dispose();
      menu.current = () => {};
    },
    [menu, session]
  );
  const roster = source?.families ?? [];
  const missing = source ? missingChecks(roster) : [];
  const pickup = roster.filter((f) => f.mode === 'pickup').length;
  const rows = roster.filter(
    (f) =>
      !excluded.has(f.id) &&
      f.mode === mode &&
      (!group || priority(f) === group) &&
      [f.name, f.id, paperEntryId(f), f.street, f.email].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  );
  const job = options.job;
  const stickers = job === 'stickers';
  const holdFor = (f: Family) => blocked(f) || (stickers ? noToys(f) : '');
  const available = rows.filter((f) => !holdFor(f));
  const selected = roster.filter((f) => picked.has(f.id));
  const labels = ['packet', 'labels', 'volunteers', 'stickers'].includes(job);
  const quantities = stickers ? selected.map(f => options.extras?.get(f.id) ?? 1) : [];
  const invalid = (stickers && quantities.some(n => !validStickerCopies(n))) ||
    (job === 'volunteers' && !validStickerCopies(options.stickerCopies ?? defaultStickerCopies));
  const change = (patch: Partial<PrintOptions>) => {
    setOptions({...options, ...patch});
    setError('');
    setMessage('');
  };
  const select = (next: Set<string>) => {
    setPicked(next);
    if (options.extras) {
      const extras = new Map([...options.extras].filter(([id]) => next.has(id)));
      setOptions(current => ({...current, extras}));
    }
    setMessage('');
    setError('');
  };
  function switchMode(value: string) {
    setMode(value);
    select(new Set());
    setQuery('');
    setGroup('');
    change({job: value === 'home' ? 'private' : 'letters', extras: undefined});
  }
  async function run(title: string, work: () => Promise<void>) {
    if (busy) return;
    setBusy(title);
    setError('');
    setMessage('');
    try {
      await work();
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy('');
    }
  }
  function importFile(file?: File) {
    if (!file || confirmed) return;
    void run('Reading sign-ups…', async () => {
      const data = await parseImport(file);
      setSource(data);
      switchMode(data.families.some((f) => f.mode === 'pickup') ? 'pickup' : 'home');
    });
  }
  function addFiles(files: File[]) {
    if (!files.length || !confirmed) return;
    void run('Reading PDFs…', async () => {
      const next = [...reports],
        index = rosterIndex(roster);
      for (const [i, file] of files.entries()) {
        if (session.signal.aborted) return;
        setBusy(`Reading PDF ${i + 1} of ${files.length}…`);
        next.push(await readPrior(file, index, session.signal));
      }
      setDraft(next);
    });
  }
  function build() {
    if (!picked.size || invalid) return;
    void run('Preparing PDF…', async () => {
      const result = await session.prepare(roster, picked, excluded, options, (p) =>
        setBusy(p.done === p.total ? 'Preparing PDF…' : `Checking upload ${p.done + 1} of ${p.total}…`)
      );
      setPreview(result);
    });
  }
  function save() {
    if (!preview) return;
    void run('Saving PDF…', async () => {
      const {fileStamp} = await import('./printing');
      if (await saveFile(preview.bytes, `${outputs[job]} - ${fileStamp()}.pdf`, 'application/pdf')) {
        setPreview(undefined);
        setMessage(`Saved ${outputs[job].toLowerCase()} for ${count(picked.size)}.`);
      }
    });
  }
  function end(id: string) {
    if (id === 'print_exit')
      void invoke('quit_print_session').catch((e) => {
        setExit('');
        setError(errText(e));
      });
    else leave(id);
  }
  const requestExit = (id: string) => (source || busy ? setExit(id) : end(id));
  menu.current = (id) => {
    if (['new_season', 'open_season', 'lock', 'print_exit'].includes(id)) {
      requestExit(id);
      return;
    }
    if (exit || busy || review || draft) return;
    if (id === 'find' && !preview) document.querySelector<HTMLInputElement>('.print-only input[type=search]')?.focus();
    if (id === 'import' && !source) csv.current?.click();
    if (id === 'print' && confirmed) {
      if (preview) document.querySelector<HTMLButtonElement>('[role=dialog] button.primary')?.click();
      else build();
    }
  };
  const files = reports.length > 0;
  return (
    <main className="app print-only" id="workspace">
      <header className="panel-head">
        <h1>Print only</h1>
        <Button onClick={() => requestExit('end')}>End session</Button>
      </header>
      <input
        hidden
        ref={csv}
        type="file"
        accept=".csv,.xlsx"
        onChange={(e) => {
          importFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        hidden
        ref={pdfs}
        type="file"
        multiple
        accept=".pdf"
        onChange={(e) => {
          addFiles(Array.from(e.target.files ?? []));
          e.target.value = '';
        }}
      />
      {!confirmed ? (
        <section className="panel panel-padding print-start">
          {!source ? (
            <>
              <h2>Make a PDF from sign-ups</h2>
              <p>Only PDFs you save will remain when you end this session.</p>
              <Button primary disabled={!!busy} onClick={() => csv.current?.click()}>
                Choose Airtable export…
              </Button>
            </>
          ) : (
            <ImportReview
              source={source}
              missing={missing}
              pickup={pickup}
              cancel={() => {
                setSource(undefined);
                setError('');
              }}
              accept={() => setConfirmed(true)}
            />
          )}
        </section>
      ) : (
        <>
          <fieldset disabled={!!busy} className="print-controls">
            <div className="print-row">
              <Field label="Families">
                <select value={mode} onChange={(e) => switchMode(e.target.value)}>
                  <option value="pickup">Pickup · {count(pickup)}</option>
                  <option value="home">Delivery · {count(roster.length - pickup)}</option>
                </select>
              </Field>
              <Field label="Priority">
                <select value={group} onChange={(e) => setGroup(e.target.value)}>
                  <option value="">All priorities</option>
                  {groups.map((g) => (
                    <option key={g} value={g}>
                      {g === 'unassigned' ? 'Unassigned' : 'Priority ' + g}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Search families">
                <input
                  type="search"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Name or Entry ID"
                />
              </Field>
              <Button onClick={() => pdfs.current?.click()}>Add printed PDFs…</Button>
              {files && (
                <Button onClick={() => setDraft(reports)}>
                  {excluded.size
                    ? 'Review ' + plural(excluded.size, 'excluded family', 'excluded families')
                    : 'Review printed PDFs'}
                </Button>
              )}
            </div>
            <div className="print-row">
              <Field label="PDF">
                <select value={job} onChange={(e) => change({job: e.target.value as Job})}>
                  {(Object.keys(outputs) as Job[])
                    .filter((j) => mode === 'pickup' || j === 'private' || j === 'stickers')
                    .map((j) => (
                      <option key={j} value={j}>
                        {outputs[j]}
                      </option>
                    ))}
                </select>
              </Field>
              {labels && (
                <Field label="Label sheets">
                  <select value={options.labelFormat} onChange={(e) => change({labelFormat: e.target.value as '5160' | '5163'})}>
                    <option value="5163">Avery 5163</option>
                    <option value="5160">Avery 5160</option>
                  </select>
                </Field>
              )}
              {job === 'volunteers' && <StickerQuantity value={options.stickerCopies ?? defaultStickerCopies}
                onChange={stickerCopies => change({stickerCopies})} />}
              {(job === 'packet' || job === 'labels') && (
                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={options.labelAddress}
                    onChange={() => change({labelAddress: !options.labelAddress})}
                  />
                  Addresses on labels
                </label>
              )}
              {(job === 'packet' || job === 'letters') && (
                <label className="checkbox">
                  <input type="checkbox" checked={options.duplex} onChange={() => change({duplex: !options.duplex})} />
                  Two-sided letters
                </label>
              )}
              {mode === 'home' && !stickers && <p>Delivery packets, labels and wish lists need planned routes in a season.</p>}
            </div>
            <section className="panel">
              <div className="panel-head">
                <div className="button-row">
                  {available.some((f) => !picked.has(f.id)) && (
                    <Button primary={!picked.size} onClick={() => select(new Set([...picked, ...available.map((f) => f.id)]))}>
                      Select {count(available.length)}
                    </Button>
                  )}
                  {!!picked.size && <Button onClick={() => select(new Set())}>Clear selection</Button>}
                </div>
                {!!picked.size && (
                  <span>
                    {stickers ? count(picked.size) + ' selected' : children(selected)}
                    {selected.some((f) => !rows.includes(f)) ? ' · Includes hidden rows' : ''}
                  </span>
                )}
                {!!picked.size && (
                  <Button primary disabled={invalid} onClick={build}>
                    Preview {stickers ? (invalid ? 'stickers' : plural(quantities.reduce((a, b) => a + b, 0), 'sticker')) : count(picked.size)}
                  </Button>
                )}
              </div>
              {invalid && <p role="alert">Enter 1 to {maxStickerCopies} stickers per family.</p>}
              {busy && <p role="status">{busy}</p>}
              {message && <p role="status">{message}</p>}
              {error && !preview && (
                <p role="alert" className="inline-warning">
                  {error}
                </p>
              )}
              <div className="print-table">
                <table>
                  <thead>
                    <tr>
                      <th>Family</th>
                      <th>Entry ID</th>
                      <th>On paper</th>
                      <th>{stickers ? 'Stickers' : 'Children'}</th>
                      <th>Priority</th>
                      <th>Review</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((f) => {
                      const hold = holdFor(f),
                        reason = reviewReason(f, defaults.letterLimit);
                      const uploads = f.children.flatMap((c) => c.files).length;
                      return (
                        <tr key={f.id}>
                          <td>
                            <label className="checkbox">
                              <input
                                type="checkbox"
                                disabled={!!hold && !picked.has(f.id)}
                                checked={picked.has(f.id)}
                                onChange={() => select(toggle(picked, f.id))}
                              />
                              {f.name || '#' + f.id}
                            </label>
                          </td>
                          <td>{f.id}</td>
                          <td>{paperEntryId(f)}</td>
                          <td>{stickers ? picked.has(f.id) && <StickerQuantity
                            name={`Stickers for ${paperEntryId(f)}`}
                            value={options.extras?.get(f.id) ?? 1}
                            onChange={n => change({extras: new Map(options.extras).set(f.id, n)})}
                          /> : f.children.length}</td>
                          <td>{priority(f)}</td>
                          <td>
                            {hold ||
                              (stickers ? '—' : reason ? (
                                <Button onClick={() => setReview(f)}>Review letter</Button>
                              ) : uploads ? (
                                plural(uploads, 'upload')
                              ) : (
                                '—'
                              ))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {!available.length && (
                  <p>
                    {rows.length
                      ? 'All matching families are excluded or on hold.'
                      : excluded.size
                        ? 'No families left in this view. Check the filters or review excluded families.'
                        : 'No families match these filters.'}
                  </p>
                )}
              </div>
            </section>
          </fieldset>
        </>
      )}
      {!confirmed && busy && <p role="status">{busy}</p>}
      {!confirmed && error && <p role="alert">{error}</p>}
      {draft && (
        <Exclusions
          reports={draft}
          previous={reports}
          roster={roster}
          excluded={excluded}
          close={() => setDraft(undefined)}
          apply={(next, omit) => {
            setReports(next);
            setExcluded(omit);
            select(new Set([...picked].filter((id) => !omit.has(id))));
            setDraft(undefined);
          }}
        />
      )}
      {review && (
        <ReviewLetter
          family={review}
          close={() => setReview(undefined)}
          accept={(f) => {
            setSource({...source!, families: roster.map((row) => (row.id === f.id ? f : row))});
            setReview(undefined);
            setError('');
          }}
        />
      )}
      {preview && (
        <PdfPreview
          pdf={preview}
          title={outputs[job]}
          busy={busy}
          error={error}
          save={save}
          close={() => {
            if (!busy) {
              setPreview(undefined);
              setError('');
            }
          }}
        />
      )}
      {exit && (
        <Modal title="End print-only session?" onClose={() => setExit('')}>
          <p>The sign-ups, drawings and selections will be discarded. Saved PDFs will remain.</p>
          <div className="form-footer">
            <Button primary onClick={() => setExit('')}>
              Cancel
            </Button>
            <Button danger disabled={busy === 'Saving PDF…'} onClick={() => end(exit)}>
              Discard session
            </Button>
          </div>
        </Modal>
      )}
    </main>
  );
}

function ImportReview({
  source,
  missing,
  pickup,
  cancel,
  accept
}: {
  source: ImportPreview;
  missing: string[];
  pickup: number;
  cancel: () => void;
  accept: () => void;
}) {
  const [checked, setChecked] = useState(false);
  const held = source.families.filter(blocked).length;
  return (
    <>
      <h2>{source.name}</h2>
      <p>
        {count(pickup)} for pickup · {count(source.families.length - pickup)} for delivery · {children(source.families)}
      </p>
      {held > 0 && <p>{count(held)} on hold</p>}
      {!!source.warnings.length && (
        <details open>
          <summary>{plural(source.warnings.length, 'import warning')}</summary>
          {source.warnings.map((w, i) => (
            <p key={i}>{w.replace(/Check (it|them) in Families:/, 'Check the pickup answers in the CSV for')}</p>
          ))}
        </details>
      )}
      {!!missing.length && (
        <>
          <p className="inline-warning">Missing {missing.join(' and ')}. This export cannot confirm all holds.</p>
          <label className="checkbox">
            <input type="checkbox" checked={checked} onChange={() => setChecked(!checked)} />I checked the missing fields in
            Airtable for families I’ll print.
          </label>
        </>
      )}
      <div className="form-footer">
        <Button onClick={cancel}>Cancel</Button>
        <Button primary disabled={!!missing.length && !checked} onClick={accept}>
          Choose families
        </Button>
      </div>
    </>
  );
}

type ExclusionProps = {
  reports: Report[];
  previous: Report[];
  roster: Family[];
  excluded: Set<string>;
  close: () => void;
  apply: (next: Report[], omit: Set<string>) => void;
};
function Exclusions({reports, previous, roster, excluded, close, apply}: ExclusionProps) {
  const [files, setFiles] = useState(reports);
  const matched = roster.filter((f) => files.some((r) => r.matches.has(f.id)));
  const [keep, setKeep] = useState(
    () => new Set(roster.filter((f) => previous.some((r) => r.matches.has(f.id)) && !excluded.has(f.id)).map((f) => f.id))
  );
  const omit = new Set(matched.filter((f) => !keep.has(f.id)).map((f) => f.id));
  return (
    <Modal title="Review printed families" onClose={close}>
      {files.map((r, i) => (
        <div key={i} className="prior-file">
          <div className="panel-head">
            <strong>{r.name}</strong>
            <Button onClick={() => setFiles(files.filter((x) => x !== r))}>Remove PDF</Button>
          </div>
          {r.issues.map((issue, j) => (
            <p key={j}>{issue}</p>
          ))}
          <details>
            <summary>
              {count(r.matches.size)} matched · {plural(r.ignored, 'page')} ignored
            </summary>
            {!!r.matches.size && <p>{[...r.matches].map(([id, paper]) => `#${paper} → ${id}`).join(', ')}</p>}
          </details>
        </div>
      ))}
      {!!matched.length && (
        <>
          <h3>Exclude checked families</h3>
          <div className="prior-matches">
            {matched.map((f) => (
              <label key={f.id} className="checkbox">
                <input type="checkbox" checked={omit.has(f.id)} onChange={() => setKeep(toggle(keep, f.id))} />
                {f.name} · #{f.id}
              </label>
            ))}
          </div>
        </>
      )}
      <div className="form-footer">
        <Button onClick={close}>Cancel</Button>
        <Button primary onClick={() => apply(files, omit)}>
          {omit.size ? 'Exclude ' + count(omit.size) : 'Apply without exclusions'}
        </Button>
      </div>
    </Modal>
  );
}

function ReviewLetter({family, close, accept}: {family: Family; close: () => void; accept: (f: Family) => void}) {
  const [draft, setDraft] = useState(() => structuredClone(family));
  const limit = defaults.letterLimit;
  return (
    <Modal title={'Review letters · ' + family.name} onClose={close}>
      {draft.children.map((c, i) => (
        <div key={c.id}>
          <Field label={c.name || 'Child ' + (i + 1)}>
            <textarea
              rows={5}
              spellCheck={false}
              value={c.clean}
              onChange={(e) => {
                const children = draft.children.slice();
                children[i] = {...c, clean: e.target.value, state: 'approved'};
                setDraft({...draft, children});
              }}
            />
          </Field>
          {c.translation && <p>English translation · {c.translation}</p>}
          {c.files.map((a) => (
            <p key={a.id}>
              {a.name} · {a.error || a.state}
            </p>
          ))}
          {letterChecks(c, limit).map((t) => (
            <p key={t}>{t}</p>
          ))}
        </div>
      ))}
      <p>Correct translations or unavailable uploads in the source, or deselect this family.</p>
      <div className="form-footer">
        <Button onClick={close}>Cancel</Button>
        <Button
          primary
          disabled={draft.children.some(
            (c) => letterChecks(c, limit).length > 0 || c.files.some((a) => ['failed', 'unsupported'].includes(a.state))
          )}
          onClick={() => accept(draft)}
        >
          Use reviewed text
        </Button>
      </div>
    </Modal>
  );
}

function PdfPreview({
  pdf,
  title,
  busy,
  error,
  save,
  close
}: {
  pdf: Preview;
  title: string;
  busy: string;
  error: string;
  save: () => void;
  close: () => void;
}) {
  const [page, setPage] = useState(1),
    [ready, setReady] = useState(0),
    [failed, setFailed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [loading] = useState(() => openPdf(pdf.bytes.slice(0)));
  useEffect(
    () => () => {
      void loading.then((task) => task.destroy()).catch(() => {});
    },
    [loading]
  );
  useEffect(() => {
    let gone = false;
    const render = async () => {
      const doc = await (await loading).promise;
      const p = await doc.getPage(page);
      const viewport = p.getViewport({scale: 1.6});
      const output = document.createElement('canvas');
      output.width = viewport.width;
      output.height = viewport.height;
      await p.render({canvasContext: output.getContext('2d')!, viewport}).promise;
      p.cleanup();
      if (gone || !canvas.current) return;
      const node = canvas.current;
      node.width = output.width;
      node.height = output.height;
      node.getContext('2d')!.drawImage(output, 0, 0);
      setReady(page);
    };
    void render().catch(() => {
      if (!gone) setFailed(true);
    });
    return () => {
      gone = true;
    };
  }, [loading, page]);
  return (
    <Modal title={title} wide onClose={close}>
      <div className="panel-head">
        {pdf.pages === 1 ? (
          <span>1 page</span>
        ) : (
          <div className="button-row">
            <Button disabled={page === 1 || !!busy} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            <span>
              Page {page} of {pdf.pages}
            </span>
            <Button disabled={page === pdf.pages || !!busy} onClick={() => setPage(page + 1)}>
              Next
            </Button>
          </div>
        )}
        <Button primary disabled={ready !== page || failed || !!busy} onClick={save}>
          Save PDF…
        </Button>
      </div>
      <p>
        {title === outputs.stickers
          ? 'Print on US Letter at actual size, single-sided.'
          : title === outputs.volunteers
          ? 'Check drawings for personal details before sharing.'
          : title === outputs.private
            ? 'Keep these letters with the coordinator.'
            : 'Share only with the intended team.'}{' '}
        PDFs are unencrypted.
      </p>
      {pdf.stickerPages && (
        <p>
          Plain paper · pages {pdf.paperPages} · Stickers · pages {pdf.stickerPages}
        </p>
      )}
      {(error || failed) && <p role="alert">{error || 'Cannot display the PDF. Close and preview again.'}</p>}
      {ready !== page && !failed && <p role="status">Loading preview…</p>}
      <div className="print-paper" key={page} tabIndex={0}>
        <canvas hidden={ready !== page} ref={canvas} aria-label={title + ' · Page ' + page} />
      </div>
    </Modal>
  );
}
