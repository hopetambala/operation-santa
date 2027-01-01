import palette from './brand/generated/print-colors.json';
import {jsPDF} from 'jspdf';
import {duration, plural, type Season} from './model';
import {assignmentRoutes, assignmentIssue, routeNumber, type Assignment} from './assignment-map';
import {assignmentLayout} from './assignment-layout';
import {drawStreets} from './StreetLayer';
import {loadFont} from './print-document';

// A standalone landscape assignment sheet. Team codes are handwritten at dispatch.
// Always regenerate from the full season, independent of the screen filters.
export async function masterMapPdf(s: Season): Promise<ArrayBuffer> {
  const rows = assignmentRoutes(s);
  const issue = assignmentIssue(s, rows);
  if (issue) throw Error(issue);
  const per = Math.ceil(rows.length / 2);
  const scale = Math.max(1, per / 30);
  const pdf = new jsPDF({
    unit: 'pt',
    format: [1224 * scale, 792 * scale],
    orientation: 'landscape',
    compress: true,
  });
  pdf.addFileToVFS('OperationSantaPacket.ttf', await loadFont());
  pdf.addFont('OperationSantaPacket.ttf', 'OperationSantaPacket', 'normal');
  pdf.setFont('OperationSantaPacket');
  const ink = palette.mapInk;
  function text(
    str: string,
    x: number,
    y: number,
    size: number,
    color = ink,
    align: 'center' | 'left' = 'left'
  ) {
    pdf
      .setFontSize(size)
      .setTextColor(color)
      .text(str, x * scale, y * scale, {align});
  }
  function marker(r: Assignment, x: number, y: number, radius: number) {
    pdf.setFillColor(r.kind === 'short' ? palette.assignmentShort : r.kind === 'special' ? palette.assignmentSpecial : palette.assignmentStandard);
    pdf.setDrawColor(palette.paper).setLineWidth(1.3);
    if (r.kind === 'short')
      pdf.roundedRect(
        (x - radius) * scale,
        (y - radius) * scale,
        2 * radius * scale,
        2 * radius * scale,
        2,
        2,
        'FD'
      );
    else pdf.circle(x * scale, y * scale, radius * scale, 'FD');
    text(
      routeNumber(r.number),
      x,
      y + radius * 0.31,
      radius * (r.number >= 100 ? 0.79 : 0.94),
      palette.paper,
      'center'
    );
  }
  text('Operation Santa   /   ' + s.settings.year, 25, 29, 12, palette.mapCaption);
  text('Master route map', 24, 62, 26);
  const summary = ['standard', 'short', 'special'].flatMap((kind) => {
    const n = rows.filter((r) => r.kind === kind).length;
    return n ? [n + ' ' + kind] : [];
  });
  text(plural(rows.length, 'route') + '   ·   ' + summary.join('   ·   '), 305, 60, 14);
  text('Write a team code beside each route.', 772, 43, 16);
  text('Times include visits and the drive back to the North Pole.', 772, 63, 11);
  const x = 24,
    y = 83,
    w = 724,
    h = 655;
  const view = assignmentLayout(
    s,
    rows,
    w,
    h,
    Math.min(27, Math.floor(h / Math.ceil(Math.sqrt(rows.length + 5))))
  );
  const canvas = document.createElement('canvas');
  drawStreets(canvas, view.proj, view.area, {w, h});
  pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', x * scale, y * scale, w * scale, h * scale);
  pdf.setDrawColor(palette.mapLine).setLineWidth(0.65);
  for (const {
    at: [a, b],
    center: [u, v],
  } of view.pins)
    pdf.line((x + a) * scale, (y + b) * scale, (x + u) * scale, (y + v) * scale);
  for (const {
    route,
    at: [a, b],
  } of view.pins)
    marker(route, x + a, y + b, 12);
  const [dx, dy] = view.depot;
  pdf.setFillColor(palette.assignmentNorthPole).circle((x + dx) * scale, (y + dy) * scale, 12 * scale, 'F');
  text('NP', x + dx, y + dy + 3.5, 10, palette.paper, 'center');
  text('Approximate centers   ·   Square = short route   ·   NP = North Pole', 24, 760, 11);
  text('© OpenStreetMap contributors · ODbL', 554, 760, 9);
  const step = Math.min(22, 653 / per);
  rows.forEach((r, i) => {
    const col = 772 + 220 * Math.floor(i / per),
      j = i % per,
      baseline = 112 + step * j;
    if (!j)
      for (const [offset, label] of [
        [0, 'Route'],
        [39, 'Stops'],
        [76, 'Time'],
        [136, 'Team'],
      ] as const)
        text(label, col + offset, 90, 10);
    marker(r, col + 14, baseline - 3, Math.min(10, step * 0.46));
    text(String(r.stops), col + 51, baseline, Math.min(11, step * 0.56), ink, 'center');
    text(duration(r.minutes), col + 76, baseline, Math.min(11, step * 0.56));
    pdf
      .setLineWidth(0.55)
      .setDrawColor(palette.mapRule)
      .line((col + 133) * scale, (baseline + 2) * scale, (col + 205) * scale, (baseline + 2) * scale);
  });
  return pdf.output('arraybuffer');
}
