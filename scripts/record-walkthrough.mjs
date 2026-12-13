#!/usr/bin/env node
// Records the full feature walkthrough (walkthroughs/FEATURE-CHECKLIST.md) as a
// macOS screen capture while WebdriverIO's Tauri service drives the Dev E2E
// build (Tauri/WKWebView — Playwright `_electron` does not apply to this app).
//
//   npm run walkthrough:record -- --variant new [--skip-build]
//   npm run walkthrough:record -- --variant old   (see CUE-SHEET.md §Old build)
//
// Safety (AGENTS.md): Dev identity only (e2e:build refuses the production ID),
// synthetic fixture data, fresh OPSANTA_DATA_DIR per run (e2e/wdio.conf.ts),
// network/keychain/native dialogs mocked by e2e/support/app.ts. The production
// app in /Applications is never built, copied, or launched by this script.
import {spawn,spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {PRODUCTION_ID} from './release-common.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);
const variant=args.includes('--variant')?args[args.indexOf('--variant')+1]:'new';
const outDir=path.join(root,'walkthroughs');
const fail=(m)=>{console.error(`✗ ${m}`);process.exit(1);};

if(args.includes('--cues-only')){ // --cues-only <run-dir>: print real cue times
  const dir=args[args.indexOf('--cues-only')+1];
  for(const l of readFileSync(path.join(dir,'cues.json'),'utf8').trim().split('\n')){const c=JSON.parse(l);const s=Math.round(c.at);console.log(`| ${c.n} | ${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')} | ${c.feature} |`);}
  process.exit(0);
}
if(process.platform!=='darwin')fail('macOS only: the capture uses ffmpeg AVFoundation.');
if(!['new','old'].includes(variant))fail(`unknown --variant ${variant}`);
// A1 (Hope, 2026-12-03): the old video is the TestFlight code (main @ e868839)
// rebuilt as the Dev E2E app in a detached worktree — never the production
// binary in /Applications, never the production bundle ID.
const OLD_REF='e86883902c03cb260d3ddc9a15c8eef76bf6a7ec';
const worktree='/tmp/opsanta-old-0.4.3';
let cwd=root;
if(variant==='old'){
  if(!existsSync(path.join(worktree,'package.json'))){console.log(`Creating worktree at ${OLD_REF}…`);const w=spawnSync('git',['worktree','add','--detach',worktree,OLD_REF],{cwd:root,stdio:'inherit'});if(w.status!==0)fail('git worktree add failed.');}
  // The walkthrough spec/config live on this branch; copy them into the old tree
  // (its own e2e/support helpers drive its own UI labels).
  spawnSync('mkdir',['-p',path.join(worktree,'e2e','walkthrough')]);
  for(const f of ['e2e/support/map-zoom.ts','e2e/walkthrough/walkthrough.e2e.ts','e2e/walkthrough/tauri.walkthrough.conf.json','e2e/wdio.walkthrough.conf.ts'])spawnSync('cp',[path.join(root,f),path.join(worktree,f)]);
  cwd=worktree;
}
for(const tool of ['ffmpeg','pdftoppm','npx','caffeinate'])if(spawnSync('which',[tool]).status!==0)fail(`${tool} not found. ffmpeg: brew install ffmpeg. Node 22+ per README.`);
// Background capture is the default (Hope, 2026-12-03): WebDriver screenshots
// assembled into the video — the app stays behind other windows (Desktop 2
// etiquette: no focus theft). --capture screen restores fronted AVFoundation.
const capture=args.includes('--capture')?args[args.indexOf('--capture')+1]:'screenshots';
let screen;
if(capture==='screen'){
  const devices=spawnSync('ffmpeg',['-hide_banner','-f','avfoundation','-list_devices','true','-i',''],{encoding:'utf8'}).stderr??'';
  screen=devices.match(/\[(\d+)\] Capture screen 0/);
  if(!screen)fail('No AVFoundation screen device. Grant Screen Recording to your terminal (System Settings → Privacy & Security → Screen Recording), then retry.');
}else if(capture!=='screenshots')fail(`unknown --capture ${capture}`);
mkdirSync(outDir,{recursive:true});
const desktop=path.join(process.env.HOME??'', 'Desktop');
const version=JSON.parse(readFileSync(path.join(cwd,'package.json'),'utf8')).version;
const stamp=new Date().toISOString().replace(/[:.]/g,'-');
const video=path.join(desktop,`walkthrough-${version}-dev-${stamp}.mp4`);
if(variant==='old'&&!existsSync(path.join(worktree,'node_modules'))){console.log('Installing old-tree dependencies (npm ci)…');const i=spawnSync('npm',['ci'],{cwd:worktree,stdio:'inherit'});if(i.status!==0)fail('npm ci failed in the old worktree.');}
if(!args.includes('--skip-build')){ // e2e:build plus the walkthrough window capability (see e2e/walkthrough/tauri.walkthrough.conf.json)
  // e2e/build.mjs's guard, for the tree being built (the old worktree has its own tauri.dev.conf.json).
  const dev=JSON.parse(readFileSync(path.join(cwd,'apps','desktop','src-tauri','tauri.dev.conf.json'),'utf8'));
  if(!dev.identifier||dev.identifier===PRODUCTION_ID)fail(`tauri.dev.conf.json must give the walkthrough app its own identifier, not ${PRODUCTION_ID}.`);
  console.log('Building the Dev E2E app with the walkthrough window capability…');
  const b=spawnSync('npx',['tauri','build','--debug','--no-bundle','--features','e2e','--config','src-tauri/tauri.dev.conf.json','--config','src-tauri/tauri.e2e.conf.json','--config','../../e2e/walkthrough/tauri.walkthrough.conf.json'],{cwd:path.join(cwd,'apps','desktop'),stdio:'inherit',env:{...process.env,VITE_E2E:'1'}});
  if(b.status!==0)fail('walkthrough build failed.');}
console.log(capture==='screen'?`Recording screen ${screen[1]} → ${video}`:`Background walkthrough → ${video} (app stays behind your windows; screenshots become the video)`);
const ff=capture==='screen'?spawn('ffmpeg',['-y','-f','avfoundation','-framerate','30','-i',`${screen[1]}:none`,'-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast',video],{stdio:['pipe','ignore','inherit']}):null;
const stop=()=>{try{ff?.stdin.write('q');}catch{}};
process.on('SIGINT',()=>{stop();process.exit(130);});
// Keep each capture isolated so a failed launch cannot reuse another run's screenshots.
const art=path.join(cwd,'e2e','.artifacts',`walkthrough-${stamp}`);
mkdirSync(art,{recursive:true});
const run=spawn('caffeinate',['-di','npx','wdio','run','e2e/wdio.walkthrough.conf.ts'],{cwd,stdio:'inherit',env:{...process.env,OPSANTA_E2E_ARTIFACTS:art,OPSANTA_WALKTHROUGH:'1',OPSANTA_WALKTHROUGH_VARIANT:variant,OPSANTA_WALKTHROUGH_FRONT:capture==='screen'?'1':''}});
run.on('exit',async(code)=>{stop();if(ff)await new Promise(r=>ff.on('exit',r));const runs=existsSync(art)?readdirSync(art).filter(d=>/^\d{4}-\d\d-\d\dT/.test(d)).sort().at(-1):undefined;
  if(capture==='screenshots'&&!runs)fail('The walkthrough produced no screenshots.');
  if(capture==='screenshots'&&runs){ // Assemble the spec's screenshots: hold each until the next was taken (2–12 s).
    const dir=path.join(art,runs);const {statSync}=await import('node:fs');const pngs=readdirSync(dir).filter(f=>/^\d+-.*\.png$/.test(f)).sort().map(f=>path.join(dir,f));
    if(pngs.length>1){
      const captions={
        'review-import':'Check the import before accepting it', 'route-cover':'Read the saved route packet cover',
        welcome:'Open Operation Santa Dev', 'new-season':'Create an encrypted season',
        families:'Check the imported families', 'walkthrough-families':'Review the family list',
        'address-review':'Review address matches', 'addresses-resolved':'Confirm the remaining pins',
        teams:'Add Santa teams', 'route-planner':'Plan the routes', 'walkthrough-routes':'Select a route',
        'house-level-stop':'Zoom in to house level and keep a numbered stop in view',
        'zoom-out':'Zoom out one level', 'fit-route':'Fit the selected route',
        'letter-cleanup':'Review flagged letters', 'cleanup-packet':'Export a cleanup packet',
        'print-center':'Review letters in Mail merge', printed:'Save the route packet as a PDF',
        'walkthrough-print':'Check the printed route', 'change-log':'Review season changes',
        settings:'Check season settings', 'locked-welcome':'Lock the season'
      };
      const frameTime=ms=>new Date(ms).toISOString().slice(11,23);
      let elapsed=0;
      const cues=['WEBVTT',''];
      const frameDir=path.join(dir,'frames');
      mkdirSync(frameDir,{recursive:true});
      const list=pngs.map((p,i)=>{
        const next=pngs[i+1];
        const duration=next?Math.min(12,Math.max(2,(statSync(next).mtimeMs-statSync(p).mtimeMs)/1000)):3;
        const frames=Math.round(duration*25);
        const label=path.basename(p,'.png').replace(/^\d+-/,'');
        cues.push(`${frameTime(elapsed)} --> ${frameTime(elapsed+frames*40)}`,captions[label]??label,'');
        elapsed+=frames*40;
        const normalized=path.join(frameDir,path.basename(p));
        const scale='scale=1440:940:force_original_aspect_ratio=decrease,pad=1440:940:(ow-iw)/2:(oh-ih)/2:color=0x202020';
        const resize=spawnSync('ffmpeg',['-y','-v','error','-i',p,'-vf',scale,'-frames:v','1',normalized]);
        if(resize.status!==0)fail(`Could not normalize ${p}`);
        return `file '${normalized}'\nduration ${(frames/25).toFixed(2)}`;
      }).join('\n')+`\nfile '${path.join(frameDir,path.basename(pngs.at(-1)))}'\n`;
      writeFileSync(path.join(dir,'concat.txt'),list);
      const a=spawnSync('ffmpeg',['-y','-v','error','-f','concat','-safe','0','-i',path.join(dir,'concat.txt'),'-vf','scale=1440:-2','-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-movflags','+faststart',video]);
      if(a.status!==0)fail('Could not assemble the screenshot recording.');
      writeFileSync(video.replace(/\.mp4$/,'.vtt'),cues.join('\n'));
      console.log(`Assembled ${pngs.length} screenshots and matching captions.`);
    }else fail('Too few screenshots to assemble a walkthrough.');
  }
  // Crop the full-screen capture to the app window (geometry written by the spec).
  if(capture==='screen'&&runs&&existsSync(path.join(art,runs,'window.json'))){try{const g=JSON.parse(readFileSync(path.join(art,runs,'window.json'),'utf8'));const cropped=video.replace('.mp4','-cropped.mp4');const c=spawnSync('ffmpeg',['-y','-v','error','-i',video,'-vf',`crop=${g.w}:${g.h}:${g.x}:${g.y},scale=1440:-2`,cropped]);if(c.status===0)console.log(`Cropped cut: ${cropped}`);}catch{}}
  console.log(code===0?`✓ Done: ${video}`:`✗ Walkthrough spec exited ${code}; partial video at ${video}`);if(runs)console.log(`Cues/screenshots/season: ${path.join(art,runs)} — real times: node scripts/record-walkthrough.mjs --cues-only "${path.join(art,runs)}"`);process.exit(code??1);});
