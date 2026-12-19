# Contributing to 5800 RC

## Start one change

Use a clean checkout. Start every feature, fix or maintenance task from the latest integrated code. Pick a short lowercase branch name with words separated by hyphens.

```sh
git switch dev
git pull --ff-only origin dev
git switch -c work/product-gallery
```

Stage specific files. Review the diff for unintended changes, credentials, private data and unlicensed assets. Keep each commit focused on a single purpose.

```sh
git add -- sections/main-product.liquid assets/product-gallery.js
git diff --cached --check
git diff --cached
git commit -m "feat(product): add thumbnail navigation to the gallery"
git push -u origin work/product-gallery
```

## Commits and pull requests

Use `type(scope): imperative summary` for commits and PR titles. Scope is optional. Use a body to explain why a non-obvious change is needed.

- `feat(cart): update the shipping meter after quantity changes`
- `fix(gifting): show the gift in the bag before the animation ends`
- `test(search): cover empty product results`
- `chore(release): prepare the first storefront preview`

Open one PR per change. State the customer or developer impact, describe the implementation, list tests actually run, and call out anything untested. Include sanitized desktop and mobile comparisons for UI work. Describe any required Shopify admin changes and how to roll back.

| Source | Base | Merge method | When |
| --- | --- | --- | --- |
| `work/<slug>` | `dev` | Squash and merge with the PR title | Scope reviewed and checks pass |
| `dev` | `main` | Merge commit | Release explicitly approved after preview testing |

The PR check validates the branch pair and title. It does not test the storefront. Run Theme Check when the theme exists. For affected pages, compare the Pop reference at desktop and mobile widths and test the changed interactions, keyboard navigation and out-of-stock states. Use a development or unpublished theme for testing. Never publish a store as part of a routine merge.

After merging a feature, update local `dev` with a fast-forward pull. Remove the merged work branch only after verifying its changes landed. Keep both long-lived branches. Merge releases with a merge commit to preserve shared history. If `dev` needs to catch up, merge `origin/main` into a new `work/sync-main` branch and use a merge commit for that sync PR.

Avoid direct pushes to `main` and `dev`, force pushes to shared branches and history rewrites after review. To undo a merged change, submit a revert on a fresh work branch through the same process.

## Public repository file policy

Track Liquid, JSON templates, snippets, locales, theme configuration, production CSS and JavaScript, licensed theme assets, tests, lockfiles, public documentation and CI configuration. Keep clean theme defaults in `config/settings_data.json`. Inspect any Shopify pull before committing it because it can replace those defaults with live merchant settings.

Keep credentials, CLI sessions, local environment files, exports, customer data, private notes, raw design bundles, generated archives, editor files and local test output outside Git. The ignore list is a safety net. Review new files individually. Use placeholder values only in `.env.example`.
