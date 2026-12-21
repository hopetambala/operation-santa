// GitHub Release notes and SHA256SUMS.txt for release/<version>/ (docs/RELEASE.md § Installing).
// The notes are what a volunteer sees on the download page, so installers come first.
// Add optional version highlights in .github/release-notes/<version>.md.
//
//   npm run release:notes [-- --dir release/0.1.0]     writes NOTES.md and SHA256SUMS.txt in that folder
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {OUT,ROOT,fail,tauriConf} from './release-common.mjs';

const REPO='hopetambala/operation-santa';
const {version}=tauriConf();
const args=process.argv.slice(2);
const dir=args.includes('--dir')?args[args.indexOf('--dir')+1]:join(OUT,version);
if(!existsSync(dir))fail(`${dir} does not exist`);

const files=readdirSync(dir).sort();
const dmg=`Operation-Santa-${version}-universal.dmg`;
const exe=`Operation-Santa-${version}-x64-setup.exe`;
const hasDmg=files.includes(dmg),hasExe=files.includes(exe);
if(!hasDmg&&!hasExe)fail(`neither ${dmg} nor ${exe} is in ${dir}`);

const sums=files.filter(f=>/\.(dmg|exe|tar\.gz)$/.test(f)).map(f=>`${createHash('sha256').update(readFileSync(join(dir,f))).digest('hex')}  ${f}`);
writeFileSync(join(dir,'SHA256SUMS.txt'),sums.join('\n')+'\n');

const download=(label,file)=>`[${label}](https://github.com/${REPO}/releases/download/v${version}/${file})`;
const notes=[`## Download Operation Santa ${version}`,''];
if(hasDmg)notes.push(`- **${download('Download for Mac (.dmg)',dmg)}** · Apple silicon and Intel`);
if(hasExe)notes.push(`- **${download('Download for Windows (.exe)',exe)}** · 64-bit (x64) · The installer is unsigned, so Windows may show a warning.`);
notes.push('',
  'Choose one installer above. You can skip the **Assets** list below.',
  '',
  '**Already installed from GitHub?** Click your initial in the app and choose **Check for updates**. In-app updates pause December 20–26. If you’ve printed packets, wait until deliveries are finished to update.',
  '');

notes.push('<details>','<summary>Installation instructions</summary>','');
if(hasDmg)notes.push(
  '**Mac**',
  '',
  '1. Open the downloaded `.dmg` file.',
  '2. Drag **Operation Santa** to **Applications**. You may need an administrator password.',
  '3. Eject the Operation Santa disk in Finder. Open **Operation Santa** from **Applications**.',
  '');
if(hasExe)notes.push(
  '**Windows**',
  '',
  '1. If Windows shows a warning, use **Verify a download** below to check the installer before continuing.',
  '2. Open the downloaded `.exe` file and follow the installer. Then open **Operation Santa** from the Start menu. It installs for your account only.',
  '');
notes.push('</details>','',
  '<details>','<summary>Verify a download (SHA-256)</summary>','',
  'If you saved the file in Downloads, run the command for your computer. Compare the result with the checksum for your file below. If they differ, do not open the file.',
  '');
if(hasDmg)notes.push(`- **Mac (Terminal)** · \`shasum -a 256 ~/Downloads/${dmg}\``);
if(hasExe)notes.push(`- **Windows (PowerShell)** · \`Get-FileHash "$HOME\\Downloads\\${exe}" -Algorithm SHA256\``);
notes.push('','```',...sums,'```','','</details>','');

const highlights=join(ROOT,'.github','release-notes',`${version}.md`);
if(existsSync(highlights))notes.push(readFileSync(highlights,'utf8').trim(),'');

writeFileSync(join(dir,'NOTES.md'),notes.join('\n'));
console.log(`✓ ${join(dir,'NOTES.md')} and SHA256SUMS.txt (${sums.length} files)`);
