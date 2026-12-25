# Mockups of v0.2.0, Full Diet

Meals, diet days, the tabs of a profile and a new home page. The maintainer approved these screens on December 25, 2026.

**`design/` still describes the site in production,** and `npm run screens` compares the site with it. This folder says what comes next. It replaces nothing: it is safe to merge before the first line of code.

| You need | Open |
|---|---|
| what each screen does, its address, its rules, its other states | [`SPEC.md`](SPEC.md), after [`../SPEC.md`](../SPEC.md) |
| to click through everything | `prototype.html`, in a browser. It works offline |
| what a screen looks like | `screens/<name>.png` |
| its structure and its exact sizes | `html/<name>.html`, with `html/mockup.css` |
| the colours | `theme.css`: three more tokens than `../theme.css` |
| the texts | `locales/fr.json` and `en.json`: those of `src/locales` in v0.1.0, with 149 new ones, 4 changed and 5 removed |
| the data of the pictures | `demo.json`, with `images/` |
| the places kept for training and health | `later/`. **Not to build** |

## Before the first line of code

- The database of v0.2.0 has its own document, which the maintainer approves separately. On December 25, 2026, he had agreed with its five decisions, not yet with the whole schema. Ask him.
- The API does not know meals yet. Its shapes in `SPEC.md` and in `demo.json` are proposals.
- The foods come from the Ciqual table 2025 of Anses. Its 2020 edition is under the French open licence (Licence Ouverte). Check the one of 2025 before importing it: <https://doi.org/10.57745/RDMHWY>.

## Moving to `design/`

`design/` is the reference, and only a decision of the maintainer changes it. Approving these mockups is one. So each lot, in its own pull request:

1. moves the pictures and the pages that it builds from here to `design/screens` and `design/html`, over the ones of v0.1;
2. adds what it needs of `mockup.css`, `theme.css`, `locales` and `demo.json` to those of `design/`;
3. moves what it builds of `SPEC.md` into `design/SPEC.md`;
4. adds its screens to `screens/screens.spec.ts`, and leaves every other one green.

After the last lot, `design/` describes v0.2.0 and this folder goes away.
