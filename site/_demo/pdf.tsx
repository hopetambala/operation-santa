import React, { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { plural, type Season, type Route } from "../../apps/desktop/src/model";
import type { Batch, Output } from "../../apps/desktop/src/sorting";

type Props = { season: Season } & ({ route: Route } | { batch: Batch; output: Output } | { pickup: number });

// Load the desktop PDF renderer only on request. Leaving the view cancels the download.
export function PdfButton(props: Props) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );
  const label =
    "route" in props
      ? props.route.label + " packet"
      : "pickup" in props
        ? "Pickup packet"
        : {
            qa: "QA checklist",
            demand: "Toy demand",
            categories: "Toy categories",
            volunteers: "Wish lists",
            letters: "Private letters",
          }[props.output];
  async function download() {
    setBusy(true);
    setFailed(false);
    try {
      const pdf = await import("../../apps/desktop/src/printing");
      if (!mounted.current) return;
      const { bytes } =
        "route" in props
          ? await pdf.packet(props.route, props.season)
          : "pickup" in props
            ? await pdf.pickupPacket(props.season)
            : await pdf.sortingPdf(props.season, props.batch, props.output);
      if (!mounted.current) return;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      link.download = "Sample - " + label + ".pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button className={"pickup" in props ? "next" : undefined} disabled={busy} onClick={download}>
        <Download />
        {busy ? "Preparing PDF…" : label + " PDF"}
        {!busy && "pickup" in props && " · " + plural(props.pickup, "family", "families")}
      </button>
      {failed && <span role="alert">Couldn’t create the PDF. Check your connection and try again.</span>}
    </>
  );
}
