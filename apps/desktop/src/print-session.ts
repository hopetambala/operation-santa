import {
  emptySeason,
  held,
  notReady,
  notReadyReason,
  paperEntryId,
  pickupErrors,
  needsLook,
  lookReasons,
  type Family,
  type Settings
} from './model';
import {applyPatch, processAll, type Progress} from './attachments';
import {toB64} from './native';
import {rosterIndex} from './prior-print';
import {noToys, sortingPlan} from './sorting';

export const outputs = {
  letters: 'Family letters',
  labels: 'Bag labels',
  packet: 'Complete pickup packet',
  volunteers: 'Volunteer wish lists and stickers',
  stickers: 'Extra ID stickers',
  qa: 'QA checklist',
  private: 'Private coordinator letters'
};
export type Job = keyof typeof outputs;
export type PrintOptions = Pick<Settings, 'labelAddress' | 'labelFormat'> & {duplex: boolean; job: Job; stickerCopies?: number; extras?: ReadonlyMap<string, number>};
export type Preview = {bytes: ArrayBuffer; pages: number; paperPages?: string; stickerPages?: string};
export function blocked(f: Family) {
  if (notReady(f)) return notReadyReason(f);
  if (held(f) || f.proposals.includes('do_not_share_with_volunteers') || f.children.some((c) => c.state === 'do_not_print'))
    return 'Coordinator hold';
  if (f.status === 'cancelled' || f.missing) return 'Cancelled or missing';
  if (!f.children.length) return 'No children listed';
  return '';
}

export const missingChecks = (families: Family[]) => ['Status', 'Flags'].filter((k) => !Object.hasOwn(families[0].raw, k));
export const reviewReason = (f: Family, limit: number) =>
  f.children.flatMap((c) => (needsLook(c, limit) ? lookReasons(c, limit) : [])).join(', ');

// This object belongs to a single mounted session. Neither originals nor
// renders enter the shared asset cache, SQLite or the active season.
export class PrintSession {
  private images = new Map<string, {mime: string; data: string}>();
  private controller = new AbortController();
  private put = async (bytes: Uint8Array<ArrayBuffer>, mime: string) => {
    this.controller.signal.throwIfAborted();
    const key = crypto.randomUUID();
    this.images.set(key, {mime, data: toB64(bytes)});
    return key;
  };
  private read = async (key: string) => this.images.get(key) ?? null;
  get signal() {
    return this.controller.signal;
  }
  dispose() {
    this.controller.abort();
    this.images.clear();
  }
  async prepare(
    roster: Family[],
    selected: Set<string>,
    excluded: Set<string>,
    options: PrintOptions,
    progress: (p: Progress) => void
  ): Promise<Preview> {
    const {signal} = this.controller;
    signal.throwIfAborted();
    const s = emptySeason();
    const {job, duplex, stickerCopies, extras, ...settings} = options;
    Object.assign(s.settings, settings);
    s.families = roster.filter((f) => selected.has(f.id) && !excluded.has(f.id));
    if (!s.families.length || s.families.length !== selected.size) throw Error('Check your selection for excluded families.');
    const index = rosterIndex(roster);
    const delivery = s.families[0].mode === 'home';
    if (delivery && job !== 'private' && job !== 'stickers') throw Error('Delivery packets and sorting require planned routes in a season.');
    for (const f of s.families) {
      if (f.mode !== s.families[0].mode) throw Error('Select pickup or delivery families separately.');
      if (blocked(f)) throw Error(`#${f.id} · ${blocked(f)}`);
      const id = paperEntryId(f);
      if (index.get(id) !== f || !/^[\w-]+$/.test(id))
        throw Error(`Check the printable Entry ID for #${f.id}. It is ambiguous or unsupported.`);
    }
    // ID-only sheets need no route, letter text or attachment downloads.
    if (job === 'stickers') {
      for (const f of s.families) {
        const reason = noToys(f);
        if (reason) throw Error(`#${f.id} · ${reason}`);
      }
      const copies = new Map(s.families.map((f) => [f.id, extras?.get(f.id) ?? 1]));
      const {stickerSheets} = await import('./printing');
      signal.throwIfAborted();
      return stickerSheets(s, s.families, copies);
    }
    const sorting = job === 'volunteers' || job === 'qa' || (job === 'private' && !delivery);
    if (sorting) {
      const skip = sortingPlan(s).skipped.find((x) => !x.counted);
      if (skip) throw Error(`#${skip.family.id} · ${skip.reason}. Remove this family from the selection.`);
    }
    // Patches stay on the session's families so another export reuses drawings.
    await processAll(
      s,
      (p) => {
        if (!signal.aborted) applyPatch(s, p);
      },
      progress,
      true,
      {put: this.put, signal}
    );
    signal.throwIfAborted();
    for (const f of s.families) {
      const error = pickupErrors(f, s)[0];
      if (error) throw Error(error + ' Check the letter or deselect this family.');
    }
    const {pickupPacket, deliveryLetters, sortingPdf} = await import('./printing');
    signal.throwIfAborted();
    if (delivery) return deliveryLetters(s, this.read);
    if (sorting) {
      const plan = sortingPlan(s);
      if (plan.batches.pickup.length !== selected.size) throw Error('Resolve the sorting holds first.');
      return sortingPdf(s, 'pickup', job === 'private' ? 'letters' : job, {readAsset: this.read, stickerCopies});
    }
    const result = await pickupPacket(s, {
      duplex,
      part: job === 'packet' ? undefined : job === 'labels' ? 'labels' : 'letters',
      readAsset: this.read
    });
    if (result.held.length) throw Error('Check the held families before printing.');
    return result;
  }
}
