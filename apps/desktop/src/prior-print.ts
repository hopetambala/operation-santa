import {pdfText} from './merge';
import {paperEntryId, type Family} from './model';
import type {TextItem} from 'pdfjs-dist/types/src/display/api';

export async function openPdf(bytes: ArrayBuffer) {
  const pdfjs = await import('pdfjs-dist');
  if (typeof window !== 'undefined')
    pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  return pdfjs.getDocument({data: bytes, isEvalSupported: false, stopAtErrors: true, useSystemFonts: false, disableFontFace: true});
}

// A paper number can also be somebody else's full Entry ID. Never prefer one
// spelling or coerce it to a number, even when filtering to one pickup group.
export function rosterIndex(families: Family[]) {
  const index = new Map<string, Family | null>();
  for (const f of families) {
    const aliases = Object.entries(f.raw)
      .filter(([k]) => k.trim().toLowerCase() === 'entry id (no prefix)')
      .map(([, v]) => v.trim())
      .filter(Boolean);
    for (const id of new Set([f.id, paperEntryId(f), ...aliases])) {
      index.set(id, index.has(id) || new Set(aliases).size > 1 ? null : f);
    }
  }
  return index;
}

const near = (x: number, y: number) => Math.abs(x - y) < 1;
const footer = 'Confidential family information. Shred after December 26.';
const conflict = 'Conflicting or incomplete family identifiers. Check the original PDF.';
type Evidence = {kind: 'letter' | 'label'; id: string; name?: string; pickup: boolean};

// Coordinates in points from the top left of US Letter. Only read fixed
// identity fields. Check-in rows, QA lists, proof pages, continuations,
// sorting stickers and anything in a child's text are never evidence.
function pageEvidence(items: TextItem[], index: ReturnType<typeof rosterIndex>): Evidence[] {
  const lines = items
    .filter((i) => i.str.trim())
    .map((i) => ({x: i.transform[4], y: 792 - i.transform[5], size: i.height, text: i.str.trim()}));
  const at = (x: number, y: number, size: number) =>
    lines.filter((l) => near(l.x, x) && near(l.y, y) && near(l.size, size)).map((l) => l.text);
  const stamp = lines.find((l) => near(l.x, 72) && near(l.y, 762))?.text ?? '';
  const pickup = /^Pickup event · v\d+ · printed /.test(stamp);
  if (!pickup && !/^Route \d+ · v\d+ · printed /.test(stamp)) return [];
  const sheet = lines.find((l) => near(l.y, 25) && l.text.startsWith('Bag labels · Avery '));
  if (sheet) {
    const format = sheet.text.match(/^Bag labels · Avery (516[03]) · US Letter · Actual Size \(100%\) · Single-sided$/)?.[1];
    if (!format || !lines.some((l) => near(l.y, 762) && l.text.endsWith(footer))) return [];
    const compact = format === '5160';
    const result: Evidence[] = [];
    for (let slot = 0; slot < (compact ? 30 : 10); slot++) {
      const x = compact ? 25.5 + 198 * (slot % 3) : 23.2 + 301.5 * (slot % 2);
      const y = 36 + (compact ? 72 * Math.floor(slot / 3) : 144 * Math.floor(slot / 2));
      const titles = at(x, y + (compact ? 18 : 26), compact ? 11 : 18);
      const fields = at(x, y + (compact ? 30 : 46), compact ? 7 : 10);
      if (!titles.length && !fields.length) continue;
      const id = fields[0]?.match(compact ? /^#([\w-]+) · / : /^Entry ID: ([\w-]+)(?: · Bag \d+ of \d+)?$/)?.[1];
      if (
        !id ||
        titles.length !== 1 ||
        fields.length !== 1 ||
        (pickup ? titles[0] !== `Pickup – #${id}` : !/^Route \d+ – Stop [\w.-]+$/.test(titles[0]))
      )
        throw Error(conflict);
      // Older sheets included a numbered suffix. Read those as well as family labels.
      // Join wrapped text only while it matches the beginning of the roster name.
      const expected = normalized(pdfText(index.get(id)?.name ?? ''));
      let name = compact
        ? fields[0].match(/^#[\w-]+ · (.+)$/)?.[1]
        : at(x, y + 58.5, 10)[0]?.match(/^Family Name: (.+)$/)?.[1];
      for (let i = compact ? 1 : 2; name && i < (compact ? 5 : 8); i++) {
        if (normalized(name) === expected) break;
        // On old compact labels even the numbered suffix could wrap.
        if (compact && / · Bag \d+ of \d+$/.test(name)) break;
        if (!expected.startsWith(normalized(name) + ' ') && !(compact && / ·(?: Bag(?: \d+(?: of)?)?)?$/.test(name))) break;
        const next = at(x, y + (compact ? 30 + i * 8.5 : 46 + i * 12.5), compact ? 7 : 10)[0];
        if (!next) break;
        name += ' ' + next;
      }
      if (compact && name && normalized(name) !== expected) name = name.replace(/ · Bag \d+ of \d+$/, '');
      if (!name) throw Error(conflict);
      result.push({kind: 'label', id, pickup, name});
    }
    return result;
  }
  if (!at(72, 774, 10).includes(footer)) return [];
  const titles = at(72, 93, 20);
  if (!titles.length) return [];
  if (pickup ? !titles[0].startsWith('Pickup · ') : !/^Route \d+ · Stop [\w.-]+$/.test(titles[0])) return [];
  const fields = lines.filter((l) => near(l.y, 91) && near(l.size, 10));
  const id = fields[0]?.text.match(pickup ? /^#([\w-]+)$/ : /^(?:.* · )?#([\w-]+)$/)?.[1];
  if (!id || titles.length !== 1 || fields.length !== 1 || fields[0].x < 310) throw Error(conflict);
  const held = at(72, 130.8, 12);
  const name = pickup ? titles[0].slice('Pickup · '.length) : undefined;
  const printed = at(72, 164.4, 16)[0]?.match(/^Family Name: (.+)$/)?.[1];
  if (name && printed && !normalized(name).startsWith(normalized(printed))) throw Error(conflict);
  if (held.length ? held[0] !== `Entry ID: ${id}` : !at(72, 129, 10).some((t) => t.startsWith('Rudolph Route:')))
    throw Error(conflict);
  return [{kind: 'letter', id, pickup, name}];
}

export type Report = {name: string; matches: Map<string, string>; issues: string[]; ignored: number};
const normalized = (s: string) => s.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
export async function readPrior(file: File, index: ReturnType<typeof rosterIndex>, signal?: AbortSignal): Promise<Report> {
  const report: Report = {name: file.name, matches: new Map(), issues: [], ignored: 0};
  if (!/\.pdf$/i.test(file.name) || file.size > 128 * 1024 * 1024) return {...report, issues: ['Choose a PDF under 128 MB.']};
  try {
    const task = await openPdf(await file.arrayBuffer());
    const cancel = () => {
      void task.destroy().catch(() => {});
    };
    signal?.addEventListener('abort', cancel, {once: true});
    try {
      signal?.throwIfAborted();
      const pdf = await task.promise;
      if (pdf.numPages > 1500) return {...report, issues: ['Over 1,500 pages. Choose a smaller PDF.']};
      const ids = new Map<string, Evidence>();
      const letters = new Set<string>(),
        labels = new Set<string>();
      for (let n = 1; n <= pdf.numPages; n++) {
        signal?.throwIfAborted();
        const page = await pdf.getPage(n);
        const vp = page.getViewport({scale: 1});
        const evidence =
          near(vp.width, 612) && near(vp.height, 792) && !vp.rotation
            ? pageEvidence((await page.getTextContent()).items.filter((i): i is TextItem => 'str' in i), index)
            : [];
        page.cleanup();
        if (!evidence.length) report.ignored++;
        for (const e of evidence) {
          const prev = ids.get(e.id);
          if (prev && (prev.pickup !== e.pickup || (prev.name && e.name && normalized(prev.name) !== normalized(e.name))))
            throw Error(conflict);
          if (!prev || e.name) ids.set(e.id, e);
          (e.kind === 'letter' ? letters : labels).add(e.id);
        }
      }
      if (letters.size && labels.size && (letters.size !== labels.size || [...letters].some((id) => !labels.has(id))))
        throw Error(conflict);
      if (!ids.size) report.issues.push('No supported family pages. Scans and private proofs cannot be matched.');
      for (const {id, name, pickup} of ids.values()) {
        const f = index.get(id);
        if (f === undefined) report.issues.push(`#${id} is absent from this CSV.`);
        else if (!f) report.issues.push(`#${id} is ambiguous.`);
        else if ((f.mode === 'pickup') !== pickup || (name && normalized(name) !== normalized(pdfText(f.name))))
          report.issues.push(`#${id} has a different name or delivery method.`);
        else report.matches.set(f.id, id);
      }
    } finally {
      signal?.removeEventListener('abort', cancel);
      await task.destroy();
    }
  } catch (e) {
    report.matches.clear();
    report.issues = [e instanceof Error && e.message === conflict ? conflict : 'Unreadable or password-protected PDF.'];
  }
  return report;
}
