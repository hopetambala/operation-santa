import {type Family,type Child,noLetter,notesForSanta} from './model';
// The words on a family's letter page, shared by the printed packet (printing.ts) and the Mail merge preview
// (mailmerge.tsx), so what the coordinator previews is what prints. No jsPDF here: the preview loads without it.
// Field labels, order and gift-table proportions follow the 2025 Word template (docs/golden-2025-merge-format.md).

// The bundled Noto Sans has no emoji; strip pictographs rather than print boxes. The preview strips them too.
export const pdfText=(t:string)=>String(t??'').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}]/gu,'').replace(/[^\S\n]+/g,' ').trim();
export const rudolphLabel=(v:string)=>v==='yes'?'Yes / Sí':v==='no'?'No':'Prefer not to answer / Prefiero no contestar';
// The gate code and its English translation, when the team wrote one in Airtable (RELEASE-UX-PLAN item 1).
export const accessText=(f:Pick<Family,'access'|'accessTranslation'>)=>[f.access,f.accessTranslation&&`English: ${f.accessTranslation}`].filter(Boolean).join('\n');
// What prints for a child who sent nothing. Neutral: volunteers shouldn't wonder whether something was held back.
export const NO_LETTER='No letter this year.';
// A child held from volunteers (do_not_print) prints only a note in team packets; the coordinator's own proof shows the letter under that note.
export const heldNote=(c:Child,coordinator:boolean)=>c.state!=='do_not_print'||noLetter(c)?'':coordinator?'Held from volunteers. The letter is below.':'Letter held by coordinator.';
// 2025 template gift table: 2070/1410/1725/2235/1860 twips across the 9300-twip text width.
export const GIFT_TABLE=[['Child Name',2070],['Child Age',1410],['Gender',1725],['1st Choice',2235],['2nd Choice',1860]] as const;
export const giftRow=(c:Child)=>[c.name,c.age,c.gender,c.first,c.second];
export const familyTags=(f:Family)=>[f.flags.includes('spanish_speaker')&&'Habla español / Spanish speaker',f.flags.includes('extra_toys')&&'Extra toys',f.flags.includes('adopt_a_family')&&'Adopt-a-family'].filter(Boolean).join(' · ');
export const PARENT_NOTES='Notes from the parent';
export function additionalInformation(f:Family,format:(text:string)=>string=pdfText){
  const english=format(f.additionalTranslation);
  return [english&&'English translation: '+english,format(f.additional)].filter(Boolean);
}
export function familyNotes(f:Family,delivery=false){
  return [
    {title:PARENT_NOTES,lines:additionalInformation(f)},
    {title:'Special requests',lines:[pdfText(f.requests)].filter(Boolean)},
    {title:'Notes for Santa',lines:delivery?[pdfText(notesForSanta(f))].filter(Boolean):[]},
  ].filter(section=>section.lines.length);
}
export const HELD_FAMILY='Letter held by coordinator. Ask the North Pole before delivering this family’s gifts.';
export const UNSUPPORTED_UPLOAD='Letter submitted online — ask the coordinator.';
