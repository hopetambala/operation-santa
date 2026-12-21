import {browser,$,$$} from '@wdio/globals';
import {csv} from './fixture';
import {choose,PASSPHRASE,SEASON_PATH,seasonAction,click,fill,nav,toast,noError,dialogText,importCsv,installMocks,queueOpen,setInput,newPassphrase,plan,lookupDone,openTab,tabCount} from './app';
// The committee's setup steps, shared by specs that start from a season with routes.
// journey.e2e.ts walks the same steps with assertions at each one; these only wait for each step to land.
export const TEAMS=[{name:'Team Rudolph',lead:'Robin Lead',phone:'(626) 555-0101',spanish:false},{name:'Team Comet',lead:'Casey Lead',phone:'(626) 555-0102',spanish:true}];
export async function createSeason(){await seasonAction('New season…');await dialogText('Start a new season');await newPassphrase(PASSPHRASE);await click('Choose where to save it');await toast(/Encrypted season created/);}
export async function importFixture(){await importCsv(csv());await dialogText('Review your import');await click('Accept import');await toast(/Children’s uploads \(letters and drawings\): 1 converted/,60000);await noError();}
export async function resolveAddresses(){await nav('Address review');await lookupDone();await openTab('Out of area');await click('Special delivery');await browser.waitUntil(async()=>await tabCount('Out of area')===0);await openTab('Addresses');await click('Accept suggestion');await $('//*[contains(text(),"Every address confirmed")]').waitForExist();}
export async function addTeams(){await nav('Teams');for(const t of TEAMS){await click('Add team');await dialogText('Santa team');await fill('Team name',t.name);await fill('Team lead',t.lead);await fill('Lead phone',t.phone);if(t.spanish)await $('//label[contains(.,"Spanish-speaking team member")]/input').click();await click('Save team');await $('[role="dialog"]').waitForExist({reverse:true});}}
// Phase 3: only letters with a warning, a problem upload or a flag need a look; the rest print as imported.
export async function lookAtFlagged(){await nav('Letter review');let n=0;while(!(await $('//*[contains(text(),"Nothing to look at")]').isExisting())){await click('Looks good · next');if(++n>40)throw Error('the letters to look at did not drain');}return n;}
// route label → family names in stop order, as the planner shows them
// Exercise the chooser the coordinator can actually see on this screen.
export async function selectRoute(label:string){
  const menu=$('select[aria-label="Choose route"]');
  if(await $('.switch-label').isDisplayed()){
    const value=await browser.execute((name:string)=>Array.from(document.querySelectorAll<HTMLOptionElement>('select[aria-label="Choose route"] option')).find(o=>o.text.startsWith(name+' · '))?.value,label);
    if(!value)throw Error('Missing route '+label);
    await choose(menu,value);
  }else{
    await $(`//button[contains(@class,"route-card")][.//strong[normalize-space()="${label}"]]`).click();
  }
  await browser.waitUntil(async()=>await $('.switch-label').isDisplayed()
    ?(await $('.switch-label span').getText())===label
    :(await $('.wide-route-name').getText())===label,{timeoutMsg:'Selecting '+label});
}
export async function readRoutes(){
  const routes:Record<string,string[]>={};
  const labels=await browser.execute(()=>[...document.querySelectorAll('.route-card strong')].map(n=>n.textContent!.trim()));
  for(const label of labels){
    await selectRoute(label);
    routes[label]=await Promise.all(await $$('.stop .stop-family strong').map(s=>s.getText()));
  }
  return routes;
}
export async function planRoutes(teams=2){await nav('Route planner');await setInput($('input[aria-label="Standard routes"]'),String(teams));await plan();await toast(new RegExp(`${teams} routes planned`));await noError();return readRoutes();}
export async function lockSeason(){await $('button.avatar').click();await click('Lock now');await toast(/Season locked/);}
export async function openSeason(){await queueOpen(SEASON_PATH);await seasonAction('Open season…');await dialogText('Unlock your season');await newPassphrase(PASSPHRASE);await click('Open season');await toast(/Encrypted season open/);}
// A fresh app with an encrypted season: sign-ups imported, addresses resolved, two teams, routes planned.
export async function routedSeason(o:{lookAtLetters:boolean}){await $('h1').waitForDisplayed({timeout:60000});const mocks=await installMocks();await createSeason();await importFixture();await resolveAddresses();await addTeams();if(o.lookAtLetters)await lookAtFlagged();const routes=await planRoutes(2);return {mocks,routes};}
