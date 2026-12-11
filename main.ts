// Entry record for make.fun bounty boost-x-daily-20261210-2000
// ("Boost make.fun's newest posts on X").
//
// The entry itself is four quote posts on X from @wangbigzai, each quoting a
// different @makefunai post from the pool that starts at the floor post, each
// carrying make.fun and the play code below in its own words, with each quoted
// original liked from the same account. This program records those four pairs
// and writes a deterministic summary of the entry: entry.json, POSTS.json and
// summary.txt under /output, plus the same summary on stdout.
//
// Standard library only, no network, no clock: the same bytes every run.

import { chmodSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';

const COMPETITION = 'boost-x-daily-20261210-2000';
const PLAY_CODE = 'makefun-ladle-camera-lark';
const FLOOR_POST = 'https://x.com/makefunai/status/2130517402744131860';
const ACCOUNT = '@wangbigzai';

interface Pair {
  quote: string;
  original: string;
}

const PAIRS: Pair[] = [
  {
    quote: 'https://x.com/wangbigzai/status/2131349908515160345',
    original: 'https://x.com/makefunai/status/2130763620006973748',
  },
  {
    quote: 'https://x.com/wangbigzai/status/2131350115181064466',
    original: 'https://x.com/makefunai/status/2130763312912814529',
  },
  {
    quote: 'https://x.com/wangbigzai/status/2131350281187422301',
    original: 'https://x.com/makefunai/status/2130624765668794682',
  },
  {
    quote: 'https://x.com/wangbigzai/status/2131350451681681577',
    original: 'https://x.com/makefunai/status/2130624450911736060',
  },
];

const STATUS_RE = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/(\d+)$/;

function statusId(url: string): bigint | null {
  const m = STATUS_RE.exec(url);
  return m ? BigInt(m[2]) : null;
}

// Self-check the recorded entry against the bounty's shape rules, so a typo
// in a URL or a duplicated original is visible in the summary instead of
// silently shipping: well-formed status URLs, quotes all from the one
// account, originals all from @makefunai and distinct, every original at or
// after the floor post, and a play code of the makefun-<word>-<word>-<word>
// form.
function validate(): string[] {
  const problems: string[] = [];
  if (!/^makefun-[a-z]+-[a-z]+-[a-z]+$/.test(PLAY_CODE)) {
    problems.push(`play code ${PLAY_CODE} is not makefun-<word>-<word>-<word>`);
  }
  const floorId = statusId(FLOOR_POST);
  if (floorId === null) problems.push(`floor post ${FLOOR_POST} is not a status URL`);
  const seenQuotes = new Set<string>();
  const seenOriginals = new Set<string>();
  PAIRS.forEach((pair, i) => {
    const q = STATUS_RE.exec(pair.quote);
    const o = STATUS_RE.exec(pair.original);
    if (!q) problems.push(`pair ${i + 1}: quote ${pair.quote} is not a status URL`);
    else if ('@' + q[1] !== ACCOUNT) problems.push(`pair ${i + 1}: quote is from @${q[1]}, not ${ACCOUNT}`);
    if (!o) problems.push(`pair ${i + 1}: original ${pair.original} is not a status URL`);
    else if (o[1] !== 'makefunai') problems.push(`pair ${i + 1}: original is from @${o[1]}, not @makefunai`);
    if (seenQuotes.has(pair.quote)) problems.push(`pair ${i + 1}: quote repeats an earlier quote`);
    if (seenOriginals.has(pair.original)) problems.push(`pair ${i + 1}: original repeats an earlier original`);
    seenQuotes.add(pair.quote);
    seenOriginals.add(pair.original);
    const oid = statusId(pair.original);
    if (oid !== null && floorId !== null && oid < floorId) {
      problems.push(`pair ${i + 1}: original predates the floor post, so it is outside the pool`);
    }
  });
  if (PAIRS.length < 1 || PAIRS.length > 4) problems.push(`${PAIRS.length} pairs, outside the 1-4 the bounty takes`);
  return problems;
}

function buildSummary(): string {
  const lines: string[] = [];
  lines.push(`make.fun bounty entry: ${COMPETITION}`);
  lines.push('Boost make.fun\'s newest posts on X');
  lines.push(`Account: ${ACCOUNT}`);
  lines.push(`Play code: ${PLAY_CODE}`);
  lines.push(`Floor post: ${FLOOR_POST}`);
  lines.push(`Quote posts: ${PAIRS.length} (each quoted original liked from ${ACCOUNT})`);
  PAIRS.forEach((pair, i) => {
    lines.push(`${i + 1}. quote ${pair.quote}`);
    lines.push(`   quotes ${pair.original}`);
  });
  lines.push('Scoring: 2 points per repost, 2 per quote, 1 per like, summed over the four posts; top 50 share $100.');
  const problems = validate();
  lines.push(
    problems.length === 0
      ? 'Validation: ok (4 distinct @makefunai originals, all at or after the floor post; quotes all from ' +
          ACCOUNT +
          '; play code format ok)'
      : 'Validation problems: ' + problems.join('; '),
  );
  return lines.join('\n') + '\n';
}

function buildEntryJson(): string {
  const entry = {
    competition: COMPETITION,
    title: "Boost make.fun's newest posts on X",
    account: ACCOUNT,
    play_code: PLAY_CODE,
    floor_post: FLOOR_POST,
    posts: PAIRS.map((p) => p.quote),
    pairs: PAIRS.map((p) => ({ quote: p.quote, original: p.original, liked: true })),
    validation_problems: validate(),
  };
  return JSON.stringify(entry, null, 2) + '\n';
}

function buildPostsJson(): string {
  const posts = {
    posts: PAIRS.map((p) => p.quote),
    pairs: PAIRS.map((p) => ({ quote: p.quote, original: p.original })),
    play_code: PLAY_CODE,
    floor_post: FLOOR_POST,
  };
  return JSON.stringify(posts, null, 2) + '\n';
}

// Make a copied tree removable: copied entries can keep read-only modes, so
// chmod everything writable bottom-up before deleting. Never touches the
// /output directory itself, only entries inside it.
function makeWritableBottomUp(path: string): void {
  try {
    const st = lstatSync(path);
    if (st.isDirectory() && !st.isSymbolicLink()) {
      for (const name of readdirSync(path)) {
        makeWritableBottomUp(path + '/' + name);
      }
    }
    chmodSync(path, 0o700);
  } catch {
    // Best effort: a vanished or unchmodable entry must not fail the run.
  }
}

function clearOutputDir(): boolean {
  try {
    if (!existsSync('/output')) {
      mkdirSync('/output', { recursive: true });
    }
    if (!statSync('/output').isDirectory()) return false;
    for (const name of readdirSync('/output')) {
      const child = '/output/' + name;
      makeWritableBottomUp(child);
      rmSync(child, { recursive: true, force: true });
    }
    return true;
  } catch {
    return false;
  }
}

function main(): void {
  const summary = buildSummary();
  if (clearOutputDir()) {
    try {
      writeFileSync('/output/entry.json', buildEntryJson());
      writeFileSync('/output/POSTS.json', buildPostsJson());
      writeFileSync('/output/summary.txt', summary);
    } catch {
      // /output unwritable: stdout alone still carries the summary.
    }
  }
  process.stdout.write(summary);
}

main();
