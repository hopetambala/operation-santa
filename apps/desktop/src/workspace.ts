export const workspaceSteps = [
  {label:'Import', pages:['Families','Address review']},
  {label:'Routes', pages:['Route planner','Assignment map','Teams']},
  // Hope, 2026-12-03: after routes, go straight to what the mail merge will look like. Letter review is the second tab.
  {label:'Mail merge', pages:['Letter pages','Letter review','Toy sorting','Production Run']},
] as const;

// Step 1 opens where its work is: Address review holds every kind of import work (addresses, duplicates, out of area,
// proposed flags), so it opens there while any is left (RELEASE-UX-PLAN item 7).
export function stepTarget(label:string,importWork:number):string {
  const step=workspaceSteps.find(s=>s.label===label);
  if(!step)return 'Families';
  return label==='Import'&&importWork>0?'Address review':step.pages[0];
}

export function stepForPage(page:string) {
  return workspaceSteps.find(step=>step.pages.some(candidate=>candidate===page));
}
