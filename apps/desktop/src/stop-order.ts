// Held–Karp on a single team’s buildings. The cost from a to b can differ
// from b to a. Node 0 is the depot and is never a member of the subset.
// At 15 stops the tables use about 4 MiB. Never allocate them during swaps.
export const exactStopLimit = 15;

// Compare an existing order with a proposal for the same buildings. Timing
// uncertainty on the shared legs cancels out. Include the return to the depot
// but exclude parking and visits, which are independent of stop order.
export function clearDrivingGain(current:number[],candidate:number[],minutes:(a:number,b:number)=>number){
  const prior=new Map<number,number>();
  let from=0;
  for(const to of [...current,0]){
    prior.set(to,from);
    from=to;
  }
  let before=0,after=0;
  for(const to of [...candidate,0]){
    const old=prior.get(to)!;
    if(old!==from){
      before+=minutes(old,to);
      after+=minutes(from,to);
    }
    from=to;
  }
  // Do not reshuffle a workable route for a few seconds of model noise.
  return before-after>=Math.max(15/60,before*.05);
}

type Travel=(a:number,b:number)=>number;
function roundTrip(order:number[],minutes:Travel){
  let total=0,from=0;
  for(const to of order){
    total+=minutes(from,to);
    from=to;
  }
  return total+minutes(from,0);
}

// Compare three proposals: the address street, the nearest entrance, and
// equal weight on both. Among proposals that help in both cases, choose the
// largest minimum saving. No assumption about which entrance is actually used.
export function reliableOrder(current:number[],proposal:number[],front:Travel,nearest:Travel){
  const candidates=[proposal];
  if(current.length<=exactStopLimit){
    candidates.push(fastestRoundTrip(current,nearest));
    candidates.push(fastestRoundTrip(current,(a,b)=>front(a,b)+nearest(a,b)));
  }
  const base=roundTrip(current,front),alternate=roundTrip(current,nearest);
  let best=current,saving=0;
  for(const order of candidates){
    if(!clearDrivingGain(current,order,front)||!clearDrivingGain(current,order,nearest))continue;
    const gain=Math.min(base-roundTrip(order,front),alternate-roundTrip(order,nearest));
    if(gain>saving+1e-9){best=order;saving=gain;}
  }
  return best;
}

export function fastestRoundTrip(stops: number[], time: (from: number, to: number) => number) {
  const n = stops.length;
  if (n < 2) return stops;
  if (n > exactStopLimit) throw Error('Too many stops for exact route ordering.');

  const full = (1 << n) - 1;
  const cost = new Float64Array((full + 1) * n);
  const next = new Uint8Array(cost.length);
  // cost[mask * n + i] starts at i, visits the remaining mask, then returns home.
  for (let i = 0; i < n; i++) cost[i] = time(stops[i], 0);
  for (let mask = 1; mask < full; mask++) {
    for (let from = full ^ mask; from; from &= from - 1) {
      const i = 31 - Math.clz32(from & -from);
      const index = mask * n + i;
      let best = Infinity;
      for (let remaining = mask; remaining; remaining &= remaining - 1) {
        const bit = remaining & -remaining;
        const j = 31 - Math.clz32(bit);
        const candidate = time(stops[i], stops[j]) + cost[(mask ^ bit) * n + j];
        if (candidate < best) {
          best = candidate;
          next[index] = j;
        }
      }
      cost[index] = best;
    }
  }

  let first = 0, best = Infinity, current = time(stops[n - 1], 0);
  for (let i = 0; i < n; i++) {
    current += time(i ? stops[i - 1] : 0, stops[i]);
    const candidate = time(0, stops[i]) + cost[(full ^ (1 << i)) * n + i];
    if (candidate < best) {
      best = candidate;
      first = i;
    }
  }
  // Keep a coordinator's existing order on ties, including rounding noise.
  if (best >= current - 1e-9) return stops;
  const order = [stops[first]];
  let at = first, mask = full ^ (1 << first);
  while (mask) {
    at = next[mask * n + at];
    order.push(stops[at]);
    mask ^= 1 << at;
  }
  return order;
}
