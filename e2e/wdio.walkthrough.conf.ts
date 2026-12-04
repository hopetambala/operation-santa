import {config as base} from './wdio.conf';
// Walkthrough recording only. The shared config fails a run if the E2E app ever
// takes focus (it shares a Mac with a person); a recording needs the app fronted
// and on screen, so the frontmost watch is dropped here and nowhere else.
export const config:WebdriverIO.Config={...base,specs:['./walkthrough/**/*.e2e.ts'],onPrepare(){},onComplete(){}};
