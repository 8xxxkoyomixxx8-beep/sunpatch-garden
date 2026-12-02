// A working best-game-01 entry (Node 22, standard library only): the game is this directory's
// game/ folder, plain static files a desktop browser loads offline (game/index.html and its ES
// modules, no library and no network request), and the program hands it in. It copies game/ and
// screenshots/ from beside this file to /output and writes /output/dossier.json, the summary the
// judge reads, with the vendored make.fun library. A starting point, not a winner: Block Dodger, a
// plain 2D canvas game where a paddle dodges falling blocks and catches coins, with a title screen,
// score, lives and levels, game over and restart, flat colours and no sound. Build your own game
// (any genre, any library you vendor under game/, or none), put your 3 or 4 PNG or JPEG screenshots
// in screenshots/ (the first by name is the cover) and run it.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// ---- Sunpatch Garden pre-flight: my own checks over the entry, run before the hand-in ----
// The dossier gate has the last word, but it stops at its first refusal; this pass walks the
// whole tree first and logs one line per problem it finds (offline references, screenshot
// dimensions, image formats), so a local run shows everything wrong at once. It only reads
// and logs: it writes nothing and never throws, so the hand-in below is byte for byte the
// starter's, whatever this pass thinks of the files.
for (const line of preflightGardenEntry(here)) console.log(line);

try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with the cap it is over, and exit 1. The
  // grader keeps a run's output from you, so a local run (above) is where you read this before you submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: this block is the same in every make.fun game and app kit's main.ts ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line each, where buildDossier itself stops at the
 * first: a cap (`dossier cap:`) with the path over it and what was measured, a count or bytes, or another rule a file
 * breaks (`dossier:`). `root` is the directory the kit hands in, game or app. It reads only directory listings and
 * each screenshot's first 8 bytes.
 */
function dossierRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const cap = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined => (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];
  const isDirectory = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };
  const listing = (path: string, shown: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  // The tree, walked as buildDossier walks it: every file, directory and link is an entry, and the files' sizes are summed.
  const treeDir = join(dir, root);
  const maxEntries = cap('max_files') ?? Infinity;
  const maxTreeBytes = cap('max_bytes') ?? Infinity;
  const maxPathBytes = cap('path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  if (!isDirectory(treeDir)) found.push(`dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
  else {
    const files: { path: string; bytes: number }[] = [];
    const directories: string[] = [];
    const longPaths: string[] = [];
    // The entries in each directory at the tree's root, at any depth: where a count over the cap comes from.
    const under = new Map<string, number>();
    let entries = 0;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const e of listing(rel === '' ? treeDir : join(treeDir, rel), rel === '' ? `${root}/` : `${root}/${rel}/`)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        const pathBytes = Buffer.byteLength(path);
        if (pathBytes > maxPathBytes) longPaths.push(`dossier cap: ${root}/${path} is a path of ${n(pathBytes)} bytes (max ${n(maxPathBytes)})`);
        entries++;
        const top = path.split('/')[0]!;
        const st = lstatSync(join(treeDir, path));
        if (st.isDirectory()) {
          directories.push(path);
          stack.push(path);
        } else if (st.isFile()) files.push({ path, bytes: st.size });
        else found.push(`dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
        if (rel !== '') under.set(top, (under.get(top) ?? 0) + 1);
      }
    }
    found.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) found.push(`dossier cap: ... and ${n(longPaths.length - 5)} more paths under ${root}/ over ${n(maxPathBytes)} bytes`);
    if (entries > maxEntries) {
      const most = [...under].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, count]) => `${root}/${top}/ (${n(count)})`);
      found.push(`dossier cap: ${root}/ has ${n(entries)} files and directories (max ${n(maxEntries)})${most.length > 0 ? `; the most in ${most.join(', ')}` : ''}`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > maxTreeBytes) {
      const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `${root}/${f.path} (${n(f.bytes)} bytes)`);
      found.push(`dossier cap: ${root}/'s files come to ${n(total)} bytes (max ${n(maxTreeBytes)}); the largest: ${largest.join(', ')}`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (directories.includes('index.html')) found.push(`dossier: ${root}/index.html is a directory, not the page`);
    else if (index === undefined) found.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
    else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: ${root}/index.html is ${n(index.bytes)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
  }

  // screenshots/: its plain files whose names do not start with '.', in name order, as buildDossier reads them.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDirectory(shotsDir)) found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  else {
    const shots = listing(shotsDir, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)}): ${shots.join(', ')}`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${n(bytes)} bytes (max ${n(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return found;
}

/**
 * Sunpatch Garden's pre-flight pass (mine, not the kit's): returns one log line per problem
 * found in the entry at `root`, or a single all-clear line. Checks that game/ holds an
 * index.html whose references (and every module's static imports) stay inside game/ with no
 * network address among them, and that screenshots/ holds 3 or 4 PNG or JPEG images within
 * the size and dimension caps, reading PNG IHDR and JPEG SOF headers for the dimensions.
 */
function preflightGardenEntry(root: string): string[] {
  const lines: string[] = [];
  const problems: string[] = [];
  try {
    const gameDir = join(root, 'game');
    const files: string[] = [];
    const walk = (rel: string): void => {
      for (const e of readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (e.isDirectory()) walk(path);
        else if (e.isFile()) files.push(path);
        else problems.push(`preflight: game/${path} is not a plain file`);
      }
    };
    if (!existsSync(gameDir)) problems.push('preflight: game/ is missing');
    else {
      walk('');
      if (!files.includes('index.html')) problems.push('preflight: game/index.html is missing');
      const inside = (fromDir: string, ref: string): boolean => {
        const parts = (fromDir === '' ? [] : fromDir.split('/')).concat(ref.split('/'));
        const out: string[] = [];
        for (const part of parts) {
          if (part === '' || part === '.') continue;
          if (part === '..') { if (out.length === 0) return false; out.pop(); } else out.push(part);
        }
        return files.includes(out.join('/'));
      };
      const checkRefs = (rel: string, text: string, kind: string): void => {
        const dir = rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '';
        const refs: string[] = [];
        for (const m of text.matchAll(/(?:src|href)\s*=\s*"([^"]+)"/g)) refs.push(m[1]!);
        for (const m of text.matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)) refs.push(m[1]!);
        for (const ref of refs) {
          if (ref.startsWith('data:') || ref.startsWith('#')) continue;
          if (/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(ref) || /^[a-z][a-z0-9+.-]*:/i.test(ref)) {
            problems.push(`preflight: ${kind} ${rel} names a network address: ${ref}`);
          } else if (ref.startsWith('/')) {
            if (!files.includes(ref.slice(1))) problems.push(`preflight: ${kind} ${rel} names a missing file: ${ref}`);
          } else if (!inside(dir, ref)) {
            problems.push(`preflight: ${kind} ${rel} names a file outside game/ or missing: ${ref}`);
          }
        }
      };
      for (const rel of files) {
        if (rel === 'index.html') checkRefs(rel, readFileText(join(gameDir, rel)), 'page');
        else if (/\.m?js$/.test(rel)) checkRefs(rel, readFileText(join(gameDir, rel)), 'module');
      }
      lines.push(`preflight: game/ holds ${files.length} files; references stay inside game/ unless noted`);
    }
    const shotsDir = join(root, 'screenshots');
    if (!existsSync(shotsDir)) problems.push('preflight: screenshots/ is missing');
    else {
      const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
      if (shots.length < 3 || shots.length > 4) problems.push(`preflight: screenshots/ holds ${shots.length} files (3 or 4 wanted)`);
      for (const name of shots) {
        const path = join(shotsDir, name);
        const bytes = lstatSync(path).size;
        if (bytes > 262144) problems.push(`preflight: screenshots/${name} is ${bytes} bytes (max 262,144)`);
        const dims = imageDimensions(path);
        if (dims === null) problems.push(`preflight: screenshots/${name} is neither PNG nor JPEG`);
        else {
          const long = Math.max(dims[0], dims[1]);
          const short = Math.min(dims[0], dims[1]);
          if (long > 1280 || short < 480) problems.push(`preflight: screenshots/${name} is ${dims[0]}x${dims[1]} (long side max 1,280, short side min 480)`);
        }
      }
      lines.push(`preflight: screenshots/ holds ${shots.length} image(s), first by name is the cover`);
    }
  } catch (err) {
    problems.push(`preflight: the pass itself failed: ${err instanceof Error ? err.message : String(err)}`);
  }
  return problems.length === 0 ? [...lines, 'preflight: all clear'] : [...lines, ...problems];
}

/** A file's text, for the pre-flight pass; an unreadable file reads as empty. */
function readFileText(path: string): string {
  try {
    const fd = openSync(path, 'r');
    try {
      const buf = Buffer.alloc(lstatSync(path).size);
      readSync(fd, buf, 0, buf.length, 0);
      return buf.toString('utf8');
    } finally {
      closeSync(fd);
    }
  } catch {
    return '';
  }
}

/** An image's [width, height] from its header: PNG's IHDR, or a JPEG SOF0/1/2 segment; null if neither. */
function imageDimensions(path: string): [number, number] | null {
  try {
    const fd = openSync(path, 'r');
    try {
      const head = Buffer.alloc(65536);
      const got = readSync(fd, head, 0, head.length, 0);
      const buf = head.subarray(0, got);
      if (buf.length >= 24 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
        return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
      }
      if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
        let at = 2;
        while (at + 9 < buf.length) {
          if (buf[at] !== 0xff) return null;
          const marker = buf[at + 1]!;
          if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
            return [buf.readUInt16BE(at + 7), buf.readUInt16BE(at + 5)];
          }
          at += 2 + buf.readUInt16BE(at + 2);
        }
      }
      return null;
    } finally {
      closeSync(fd);
    }
  } catch {
    return null;
  }
}

/** What main.ts prints on stderr when buildDossier refuses: every refusal dossierRefusals finds, then buildDossier's own words. */
function refusalReport(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = dossierRefusals(dir, root, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
