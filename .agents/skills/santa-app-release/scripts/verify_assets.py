"""Audit downloaded Operation Santa assets from a trusted release checkout. Python 3.11+."""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import tomllib

BASE = "https://github.com/hopetambala/operation-santa/releases"
TAURI = Path("apps/desktop/src-tauri")


def require(ok, message):
    if not ok:
        raise SystemExit(message)


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def verify_signatures(key, signatures):
    # Use Tauri's existing verifier, with Cargo offline and all build products temporary.
    packages = tomllib.loads(Path("Cargo.lock").read_text())["package"]
    versions = {pkg["version"] for pkg in packages if pkg["name"] == "minisign-verify"}
    require(len(versions) == 1, "Check the minisign-verify version in Cargo.lock")
    version = versions.pop()
    require(re.fullmatch(r"\d+\.\d+\.\d+", version), "Unexpected verifier version")
    with tempfile.TemporaryDirectory(prefix="santa-verify-") as directory:
        tmp = Path(directory)
        (tmp / "Cargo.toml").write_text(f'''[workspace]
[package]
name = "santa-verify"
version = "0.1.0"
edition = "2021"
[dependencies]
minisign-verify = "={version}"
''')
        (tmp / "src").mkdir()
        (tmp / "src/main.rs").write_text('''use minisign_verify::{PublicKey, Signature};
use std::{env, fs};
fn main() {
    let key = PublicKey::decode(&fs::read_to_string("key").unwrap()).unwrap();
    for (i, path) in env::args_os().skip(1).enumerate() {
        let text = fs::read_to_string(format!("sig{i}")).unwrap();
        let sig = Signature::decode(&text).unwrap();
        key.verify(&fs::read(path).unwrap(), &sig, false).expect("Invalid updater signature");
    }
}
''')
        (tmp / "key").write_bytes(base64.b64decode(key, validate=True))
        for i, sig in enumerate(signatures.values()):
            (tmp / f"sig{i}").write_bytes(base64.b64decode(sig, validate=True))
        subprocess.run(
            ["cargo", "run", "--offline", "--quiet", "--", *signatures.keys()],
            cwd=tmp, env={**os.environ, "CARGO_TARGET_DIR": str(tmp / "target")}, check=True,
        )


def verify(version, folder, compare):
    require(re.fullmatch(r"\d+\.\d+\.\d+", version), "Expected a stable X.Y.Z version")
    app = json.loads((TAURI / "tauri.conf.json").read_text())
    require(app["identifier"] == "org.pasadenajaycees.opsanta", "Wrong app identity")
    require(app["version"] == version == json.loads(Path("package.json").read_text())["version"],
            "Version does not match the checkout")
    updater = json.loads((TAURI / "tauri.updater.conf.json").read_text())["plugins"]["updater"]
    require(updater["endpoints"] == [f"{BASE}/latest/download/latest.json"], "Unexpected feed")
    stem = f"Operation-Santa-{version}-"
    dmg, mac, win = (stem + suffix for suffix in ("universal.dmg", "universal.app.tar.gz", "x64-setup.exe"))
    packages = {dmg, mac, win}
    expected = packages | {mac + ".sig", win + ".sig", "SHA256SUMS.txt", "latest.json"}
    for directory in (folder, compare):
        if directory is None:
            continue
        entries = list(directory.iterdir())
        require({f.name for f in entries} == expected, "Expected exactly seven release assets")
        require(all(f.is_file() and not f.is_symlink() for f in entries), "Expected regular files")
    if compare is not None:
        require(not folder.samefile(compare), "Download the two sets independently")
        for name in expected:
            require(digest(folder / name) == digest(compare / name), f"Different copies of {name}")
    sums = (folder / "SHA256SUMS.txt").read_text().splitlines()
    require(len(sums) == 3 and set(sums) == {f"{digest(folder / name)}  {name}" for name in packages},
            "Incorrect SHA-256 checksum list")
    manifest = json.loads((folder / "latest.json").read_text())
    require(manifest["version"] == version, "Incorrect feed version")
    targets = {"darwin-aarch64": mac, "darwin-x86_64": mac, "windows-x86_64": win}
    require(set(manifest["platforms"]) == set(targets), "Unexpected updater platforms")
    signatures = {}
    for target, name in targets.items():
        entry = manifest["platforms"][target]
        require(entry["url"] == f"{BASE}/download/v{version}/{name}", f"Wrong URL for {target}")
        sig = (folder / (name + ".sig")).read_text().strip()
        require(entry["signature"] == sig, f"Signature differs for {target}")
        signatures[(folder / name).resolve()] = sig
    verify_signatures(updater["pubkey"], signatures)
    print(f"Verified {version} assets, SHA-256 checksums, updater URLs and signatures.")
    if compare is not None:
        print("All seven file hashes agree between directories.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("version")
    parser.add_argument("folder", type=Path)
    parser.add_argument("--compare", type=Path)
    args = parser.parse_args()
    verify(args.version, args.folder, args.compare)
