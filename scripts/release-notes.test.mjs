import {describe,expect,it} from 'vitest';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ROOT,tauriConf} from './release-common.mjs';

const {version}=tauriConf();
const dmg=`Operation-Santa-${version}-universal.dmg`;
const exe=`Operation-Santa-${version}-x64-setup.exe`;
const archive=`Operation-Santa-${version}-universal.app.tar.gz`;

function generate(files){
  const dir=mkdtempSync(join(tmpdir(),'opsanta-notes-'));
  try{
    for(const name of files)writeFileSync(join(dir,name),'test');
    execFileSync(process.execPath,[join(ROOT,'scripts/release-notes.mjs'),'--dir',dir]);
    const read=name=>readFileSync(join(dir,name),'utf8');
    return {notes:read('NOTES.md'),sums:read('SHA256SUMS.txt')};
  }finally{rmSync(dir,{recursive:true,force:true})}
}

describe('Volunteer release notes',()=>{
  it('leads with the two installers and folds away installation steps and checksums',()=>{
    const {notes,sums}=generate([archive,dmg,exe,exe+'.sig','latest.json']);
    const base=`https://github.com/hopetambala/operation-santa/releases/download/v${version}/`;
    const intro=notes.split('<details>')[0];
    expect(intro).toContain(`[Download for Mac (.dmg)](${base}${dmg})`);
    expect(intro).toContain(`[Download for Windows (.exe)](${base}${exe})`);
    expect(intro).toContain('unsigned');
    expect(intro).not.toContain(archive);
    const sections=notes.match(/<details>[\s\S]*?<\/details>/g);
    expect(sections).toHaveLength(2);
    expect(sections[0]).toContain('Applications');
    expect(sections[1]).toContain(sums);
    expect(sums.trim().split('\n').map(line=>line.split('  ')[1])).toEqual([archive,dmg,exe]);
    expect(notes.replace(sections[1],'')).not.toMatch(/[0-9a-f]{64}/);
  });
  it('only offers available installers and matching verification commands',()=>{
    const mac=generate([dmg]).notes;
    const windows=generate([exe]).notes;
    expect(mac).toContain(`shasum -a 256 ~/Downloads/${dmg}`);
    expect(mac).not.toContain('Windows');
    expect(windows).toContain(`Get-FileHash "$HOME\\Downloads\\${exe}" -Algorithm SHA256`);
    expect(windows).not.toContain('Mac (Terminal)');
    expect(windows).not.toContain('Download for Mac');
  });
});
