# 5800 RC Shopify theme

Custom Shopify Online Store 2.0 theme for 5800 RC. The approved Pop storefront is the visual reference for desktop and mobile. Preserve its layout, typography, imagery and interactions during the Liquid conversion.

The repository root is the theme root. Keep the original design exports, internal notes and store data outside this public repository.

## Branches

- `main` holds releases. Only a release pull request from `dev` goes here.
- `dev` integrates tested changes before release.
- `work/<short-description>` starts at the latest `dev`. Each branch covers one feature or fix and returns to `dev` through a pull request.

See [Contributing](CONTRIBUTING.md) for the branch workflow, commit examples, review checklist and file policy.

## Design reference

The approved snapshot is `5800-RC-redesign-pop.html`. Its SHA-256 digest is `3f6d61f16afa4e8a82d0c6a11b36b38bef65c8e4da4c4ef961e5c98c1fa3bbbf`. Use a local copy to compare storefront changes. Record any approved change to the reference in its own PR.

## Local development

### Docker preview

With Docker Engine and Docker Compose installed, run these commands from the repository root. Stop any existing preview on port 5800 first.

```sh
docker compose up --build --wait
docker compose ps
```

Open [the local store](http://127.0.0.1:5800/). The container includes Node.js and sample products. No Shopify login is needed. To use your own local catalogue, place it in the ignored file `tests/local-catalogue.json` and start with the following command instead.

```sh
docker compose -f compose.yaml -f compose.catalogue.yaml up --build --wait
```

The extra Compose file mounts the catalogue read-only at runtime. The image excludes it. Rerun the same start command after theme edits. After editing only the mounted catalogue, run `docker compose restart preview`. Use `docker compose logs preview` to diagnose errors and `docker compose down` to stop. Restarting clears the temporary cart. Checkout and form submissions are simulated.

### Native preview and tests

Use Node.js 24, npm and desktop Chrome. From the repository root run the following commands.

```sh
npm ci
npm run check
npm test
npm run preview
```

Open [the local store](http://127.0.0.1:5800/). The preview binds to this computer. Stop it with Ctrl+C. It uses LiquidJS, local product fixtures and a temporary in-memory cart shared across tabs. It cannot process real orders or submissions. Use sample information only.

`npm run check` runs Shopify Theme Check, parses the storefront JavaScript and checks 22 local routes plus empty and sold-out states. `npm test` runs the Chrome journeys and writes captures under `test-results/`. Set `RC_SYNTHETIC=1` to force the synthetic catalogue if a private `tests/local-catalogue.json` is present. Restart the preview after editing snippets, settings or fixtures.

## Store handoff

Run `npm run package` to build a Shopify upload ZIP. The package contains only the Shopify theme directories. Store-specific content, the test harness, private catalogue fixtures and Git metadata stay outside the package.

Follow the [setup and verification guide](docs/store-setup.md) for the catalogue, theme editor, shipping, gifting, and final store tests. A merge or package build does not deploy a store.
