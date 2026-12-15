import {describe,expect,it} from 'vitest';
import {altoolCommands} from './release-altool.mjs';
import {join,resolve} from 'node:path';

const pkg=resolve('release','Candidate.pkg');
const keyDir=resolve('temp','private_keys');
const key={APPLE_API_KEY_ID:'EXAMPLE',APPLE_API_ISSUER:'fixture',APPLE_API_KEY:join(keyDir,'AuthKey_EXAMPLE.p8')};
const legacy='altool --validate-app -f <file> -t <platform>\naltool --upload-app -f <file> -t <platform>';
describe('TestFlight upload commands',()=>{
  it('uses the validate and upload forms advertised by the macos-15 runner',()=>{
    const commands=altoolCommands(legacy,pkg,key);
    const args=['-f',pkg,'-t','osx','--apiKey','EXAMPLE','--apiIssuer','fixture'];
    expect(commands.validate).toEqual(['--validate-app',...args]);
    expect(commands.upload).toEqual(['--upload-app',...args]);
    expect(commands.options.env.API_PRIVATE_KEYS_DIR).toBe(keyDir);
    expect(commands.options.cwd).toBe(resolve('temp'));
  });
  it('keeps the modern explicit key path and waits for upload processing',()=>{
    const commands=altoolCommands('altool --upload-package <file> --wait',pkg,key);
    const auth=['--api-key','EXAMPLE','--api-issuer','fixture','--p8-file-path',key.APPLE_API_KEY];
    expect(commands.validate).toEqual(['--validate-app',pkg,...auth]);
    expect(commands.upload).toEqual(['--upload-package',pkg,'--wait',...auth]);
  });
});
