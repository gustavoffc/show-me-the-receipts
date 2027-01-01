# Publishing, and what happens when something breaks

## How it gets published

Every push to `main` starts [publish.yml](.github/workflows/publish.yml), which does three things in order:

1. Runs all the tests. If one fails, nothing is published and the page that is online stays as it was.
2. Publishes the folder `site/` on GitHub Pages.
3. Opens the published page in a real Chrome and uses it from beginning to end.

## Checklist for the first version

Before publishing:

- [x] `npm test` and `npm run test:browser` pass.
- [x] The tests can fail: I broke the code in 21 ways and they notice all of them. On GitHub they cannot be skipped.
- [x] The tests do not get old: they also pass with the clock 400 days ahead.
- [x] There is no key or password in the repository. The AI runs in the browser, so there is none to hide.
- [x] The page cannot send a receipt anywhere. One line in `index.html` forbids it, and a test checks that no request goes out.
- [x] It works inside a folder. The address is `/show-me-the-receipts/` and not the root of the site, so I ran the browser tests like that too.
- [x] It works without AI, without storage, at 320 pixels wide, with the keyboard alone and with reduced motion.
- [x] The licenses of the typefaces and of the code are in the repository.
- [x] The AI of Chrome was measured against the exam, and the README has [the results](README.md#is-it-better-than-the-rules).
- [x] GitHub Pages is set to publish from GitHub Actions.

After publishing:

- [x] The browser tests pass on the published page.
- [x] Lighthouse and WAVE on the published page, with the results in [AUDIT.md](AUDIT.md).
- [x] I did the whole trip myself, with the keyboard and on my phone.
- [x] The page went back to an older version and forward again, to know that it works before it is needed.

Signed off by: Gustavo Fernández Calvi, January 1, 2027

## How it fails

The rule is that a failure never leaves somebody without the work they did, and never fills a gap with something invented.

| Somebody did not wait for the AI | The browser refuses to save | The paper has problems |
|---|---|---|
| ![Simple rules read the receipt, and the page says so](docs/img/fail-stopped.png) | ![The page says it could not save and keeps the expense on the screen](docs/img/fail-storage.png) | ![Three reasons not to save, each one next to its value](docs/img/fail-problems.png) |

The rest of the cases are in the table of the [README](README.md#what-happens-when-it-fails).

## How I find out

- [watch.yml](.github/workflows/watch.yml) opens the published page once a day and uses it like a person would. If a step fails, GitHub sends me an email.
- What I do not see: the errors in the browser of each visitor. To see them, the page would have to send data out, and not sending anything is part of what it promises.

## How to go back

The quick way, without touching the code: in the Actions tab, open the last run that worked and press "Re-run all jobs". It tests and publishes that version again. GitHub allows it for 30 days; after that, only the second way.

It was tried on the first day, and the first try failed: that version had an error that made one of its own tests too slow ([the story](AUDIT.md#what-i-changed-because-of-it)), and what does not pass its tests is not published. So the two first versions cannot come back this way, and the ones after them can. If it happens again, the second way undoes only the commit that broke the page, and keeps the corrections that came before.

Then, to leave the code as it was:

```
git revert <the commit that broke it>
git push
```

The expenses of each person are safe in both cases, because they are in their browser and not in what gets published.
