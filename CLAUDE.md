# Working in this repository

Some files here are big enough to fill a session's context and stop it with "Autocompact is thrashing".
Find the part you need first, then read only those lines.

## Never read these whole

- `MOASHIR-HISTORY.md` (over 80 KB), the owner's notes one folder above this repository, if it is there
- `app/beedo_app/web/`: `app.js` (190 KB), `i18n.js` (125 KB, Arabic), `index.html` (56 KB), `app.css` (55 KB)
- `app/beedo_app/`: `main.py` (55 KB), `engine.py` (43 KB)
- `app/packaging/guide/`: `make_guide.js`, `make_guide_ar.js` (about 70 KB each)

Each of these prints a short outline with line numbers:

```
grep -nE '^/\* [-=]' app/beedo_app/web/app.js | cut -c1-120
grep -nE '^ *(//|/\*)' app/beedo_app/web/i18n.js | cut -c1-120
grep -n '<section' app/beedo_app/web/index.html
grep -nE '^/\*' app/beedo_app/web/app.css | cut -c1-120
grep -nE '^ *(def|class) ' app/beedo_app/main.py | cut -c1-120
grep -nE "h[12]\('" app/packaging/guide/make_guide.js | cut -c1-120
```

- When you are told to start with `MOASHIR-HISTORY.md`, list its headings with
  `grep -n '^#' ../MOASHIR-HISTORY.md | cut -c1-120`, then read only the open items and the newest log entries,
  about 50 lines at a time. Some of its lines are over 1,500 characters.
- Read `.github/workflows/build-android.yml` (16 KB) by job or step, not whole.
- A screen change often touches the first four together. Work on one at a time, about 200 lines per read.
- Don't open `app/beedo_app/web/vendor/` (one line is 163,000 characters) or `app/uv.lock`.
- Don't open the guide PDFs and Word files to check wording; the text is in the `make_guide` scripts. Look at
  screenshots and icons one at a time, only when the task is about them.

## Keep command output short

- Search with `git grep -n "text" -- ':!app/beedo_app/web/vendor' | cut -c1-200 | head -40`.
- Look at `git show --stat <commit>` first, then one file: `git show <commit> -- <path>`. Some commits are over 40 KB.
- Send builds and CI logs to a file outside the repository, then read the end: `<command> > /tmp/build.log 2>&1; tail -40 /tmp/build.log`.

## Tests

`cd app && uv run pytest -q`
