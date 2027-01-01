# Rules for the AI assistant

## What this is

Show Me the Receipts turns a pasted receipt into an expense. It is my final project for the Front-end AI Engineering track of FlyRank.

## The two rules that do not change

- The AI never writes a value. It answers with line numbers and a category from a closed list, and the code copies what the line says.
- Nothing leaves the browser. There is no server, no analytics and no key. The Content-Security-Policy in `index.html` enforces it.

## Stack

- HTML, CSS and JavaScript modules, served as they are from `site/`. No framework, no build step, no dependencies.
- Node only for the local server and the tests, with its own test runner.
- Every path is relative, because the site lives under `/show-me-the-receipts/`.

## Conventions

- Code, comments and pages in English, with plain words. The examples of receipts are in Spanish.
- A comment says why, not what. I have to be able to explain every line to a reviewer, so prefer the simple version.
- What a person sees goes in `views/`. Decisions go in the other files, which run in Node without a browser.
- Text from a receipt goes in with `el()`, never with `innerHTML`.
- Commits follow Conventional Commits: `type(scope): what changes`.

## Before saying that something is done

- `npm test` and `npm run test:browser`.
- It works with the keyboard, with a focus you can see, at 320 pixels, and with `prefers-reduced-motion`.
- It only animates `transform` and `opacity`.
- Never use `EXAM` in `eval/receipts.js` to improve the rules or the prompt. That is what `PRACTICE` is for.

## Ask first

- Before pushing, publishing or changing anything on GitHub.
- Before adding a dependency.
