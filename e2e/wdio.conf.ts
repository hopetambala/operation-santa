import {spawnSync,execFile} from 'node:child_process';
import path from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
// Real-app E2E: drives the debug Tauri binary through WebdriverIO's embedded WebDriver server.
// On macOS this is the only WebDriver path into WKWebView; tauri-driver covers Windows/Linux only.
// Build first with `npm run e2e:build` (bundles the frontend with VITE_E2E=1 and withGlobalTauri on).
const root=path.resolve(import.meta.dirname,'..');
// OPSANTA_E2E_APP points at another build of the E2E app: npm run e2e:sandbox uses its sandboxed .app.
const app=process.env.OPSANTA_E2E_APP??path.join(root,'target','debug',process.platform==='win32'?'opsanta.exe':'opsanta');
// Evidence goes to e2e/.artifacts unless OPSANTA_E2E_ARTIFACTS names another folder: a local run that has to keep its
// files out of the repo (e2e/simulation/README.md) sets it. Run folders, app data, logs and panics all follow it.
const artifacts=process.env.OPSANTA_E2E_ARTIFACTS?path.resolve(process.env.OPSANTA_E2E_ARTIFACTS):path.join(root,'e2e','.artifacts');
// The app inherits this and writes any panic there (main.rs `record_panics`); CI uploads e2e/.artifacts.
process.env.OPSANTA_E2E_LOG=path.join(artifacts,'app-panics.log');
// A fresh app data folder per run (main.rs `app_data`, honored only in E2E builds), so season working copies and backups
// from tests never pile up in a real install's Application Support. The sandbox proof is the exception: there the
// container is what's under test, and the sandbox wouldn't allow a folder outside it anyway.
if(!process.env.OPSANTA_SANDBOX_ID)process.env.OPSANTA_DATA_DIR??=path.join(artifacts,`appdata-${new Date().toISOString().replace(/[:.]/g,'-')}`);
export const config:WebdriverIO.Config={
 runner:'local',
 specs:['./specs/**/*.e2e.ts'],
 maxInstances:1,
 capabilities:[{browserName:'tauri','tauri:options':{application:app}} as WebdriverIO.Capabilities],
 services:[['tauri',{appBinaryPath:app,driverProvider:'embedded',captureFrontendLogs:true,captureBackendLogs:true,logDir:path.join(artifacts,'logs')}]],
 framework:'mocha',
 mochaOpts:{ui:'bdd',timeout:10*60*1000,bail:true},
 reporters:['spec'],
 logLevel:'warn',
 // A13: the service's per-command focus recovery never matches this app (the window is titled "Operation Santa", the page
 // "Operation Santa · Route planner"), so before every element lookup it ran about ten scripts in the app: window states,
 // a sync of each of the nine mocks, and a window switch that fails. On Windows the embedded WebDriver plugin can corrupt
 // the app's heap while it runs scripts (webdriverio/desktop-mobile#1079, #1095), and with that traffic the app crashed
 // mid-spec in most Windows runs: 14 crash dumps in 9 suites, against 0 in 21 suites with this switch. Choosing the one
 // window explicitly turns the recovery off. Mocks still sync after every click, setValue and browser.tauri.execute.
 // beforeSuite, not before: the config's before runs ahead of the service's, which is what adds browser.tauri.
 async beforeSuite(){await browser.tauri.switchWindow('main');},
 // The plugin bug is upstream and still possible at the lower traffic, so a Windows spec file gets one retry, in a fresh
 // app. CI's exit-code log (e2e/watch-app-exits.ps1) still flags any crash the retry hides.
 specFileRetries:process.platform==='win32'?1:0,
 // The Tauri service starts the app once and only replaces it if it dies, so spec files would share one app and its
 // state. Stop it after each spec file; the service sees the port closed and starts a fresh app for the next one.
 onPrepare(){if(process.platform==='darwin')frontWatch=setInterval(lookAtFront,500);},
 onComplete(){clearInterval(frontWatch);if(process.platform!=='darwin')return;console.log(`The app was frontmost in ${front} of ${looked} checks.`);if(front||!looked)throw Error(looked?'The E2E app took focus from the person using this Mac.':'The frontmost app could not be read.');},
 async onWorkerEnd(){stopApp();for(let i=0;i<60&&await appListening();i++)await sleep(250);},
 waitforTimeout:15000,
};
// Only this build of the app, matched by its full path, so an installed copy of Operation Santa keeps running.
// A run on a Mac someone is using must never take the keyboard from them (main.rs stay_behind), launch included, so the
// frontmost app is checked twice a second and the run fails if it was ever this one.
let frontWatch:NodeJS.Timeout|undefined,front=0,looked=0;
const lookAtFront=()=>execFile('/bin/sh',['-c','ps -ww -o comm= -p "$(lsappinfo info -only pid "$(lsappinfo front)" | tr -dc 0-9)"'],(e,out)=>{if(e)return;looked++;if(out.trim()===app)front++;});
function stopApp(){if(process.platform==='win32')spawnSync('powershell',['-NoProfile','-Command',`Get-Process opsanta -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq '${app.replace(/'/g,"''")}' } | Stop-Process -Force`]);else spawnSync('pkill',['-f',`^${app.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}$`]);}
async function appListening(){try{return (await fetch('http://127.0.0.1:4445/status',{signal:AbortSignal.timeout(1000)})).ok}catch{return false}}
