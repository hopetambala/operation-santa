import {config as base} from './wdio.conf';
// Walkthrough recording only. The default background capture keeps the shared config's focus watch: the app must never
// take focus from the person using this Mac. Only `--capture screen` (OPSANTA_WALKTHROUGH_FRONT=1) fronts the window
// so ffmpeg can film it, and only that mode drops the watch.
const fronted=process.env.OPSANTA_WALKTHROUGH_FRONT==='1';
export const config:WebdriverIO.Config={...base,specs:['./walkthrough/**/*.e2e.ts'],...(fronted?{onPrepare(){},onComplete(){}}:{})};
