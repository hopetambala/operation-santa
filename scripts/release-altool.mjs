// Select once before validation. Never retry an upload with another syntax.
import {basename,dirname} from 'node:path';

export function altoolCommands(help,pkg,{APPLE_API_KEY_ID:id,APPLE_API_ISSUER:issuer,APPLE_API_KEY:key}){
  if(/--validate-app\s+-f\s+<file>/i.test(help)&&/--upload-app\s+-f\s+<file>/i.test(help)){
    if(basename(key)!==`AuthKey_${id}.p8`)throw Error('This version of altool requires the key filename AuthKey_<key ID>.p8.');
    const args=['-f',pkg,'-t','osx','--apiKey',id,'--apiIssuer',issuer];
    const dir=dirname(key);
    // Older Xcodes search ./private_keys. Both the CI keychain setup and
    // the local App Store Connect credentials use that directory name.
    const options={env:{...process.env,API_PRIVATE_KEYS_DIR:dir}};
    if(basename(dir)==='private_keys')options.cwd=dirname(dir);
    return {validate:['--validate-app',...args],upload:['--upload-app',...args],options};
  }
  const auth=['--api-key',id,'--api-issuer',issuer,'--p8-file-path',key];
  return {validate:['--validate-app',pkg,...auth],upload:['--upload-package',pkg,'--wait',...auth],options:{}};
}
