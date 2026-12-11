# Revision pass

First version of `main.ts` recorded the four quote/original pairs, the play
code and the floor post, and wrote `entry.json`, `POSTS.json` and
`summary.txt` to `/output` (clearing only entries inside it, chmodding copied
entries writable bottom-up first) while printing the same summary to stdout.
It was run locally from a different working directory and exited 0 with all
three files written.

What changed in the revision, and why:

- Added a `validate()` self-check of the recorded entry against the bounty's
  shape rules: every quote and original must be a well-formed
  `https://x.com/<handle>/status/<id>` URL, quotes must all come from the one
  account (@wangbigzai), originals must all come from @makefunai, no quote or
  original may repeat (one post per make.fun post), every original's status
  id must be at or after the floor post's id (ids are compared as `BigInt`,
  since X status ids exceed `Number.MAX_SAFE_INTEGER` precision headroom for
  exact ordering), the pair count must be within the 1–4 the bounty takes,
  and the play code must match the `makefun-<word>-<word>-<word>` form.
- The summary now ends with the validation verdict, and `entry.json` carries
  a `validation_problems` array, so a typo'd URL or a duplicated original
  would be visible in the program's own output instead of silently shipping
  an entry the house would refuse.

The recorded data passes validation: 4 distinct @makefunai originals, all
after the floor post, quotes all from @wangbigzai, play code format ok.
Nothing else changed: output stays deterministic (no network, no clock), and
a missing or unwritable `/output` still falls back to stdout with exit 0.
