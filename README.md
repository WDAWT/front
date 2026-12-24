# WDAWT – front end

_What Drugs Are We Taking_. The name is a joke: the site is about **food supplements**. Users list the supplements they take, anyone can browse their programs, and the site warns them one week before they run out.

This repository contains the site. The API lives in [WDAWT/back](https://github.com/WDAWT/back).

## Run it

You need Docker.

```bash
docker compose up
```

This builds the site from the branch you are on, and starts it with the published API, PostgreSQL and the S3 storage. Then open <http://localhost:3000>.

The documentation of the API is at <http://localhost:8100/docs>. The data and the ports are not those of `WDAWT/back`, so both can run at the same time.

To create an admin, leave `docker compose up` running and type this in another terminal:

```bash
docker compose exec api python -m src.entrypoints.cli create-admin --email admin@example.com --username Admin
```

After switching to another branch, stop with Ctrl+C and run the same command again: the site is rebuilt every time. `docker compose down` removes the containers and keeps the data. Add `-v` to delete the data too.

## Work on the code

You also need [Node.js](https://nodejs.org), in the version of `.nvmrc` or at least 22.12. Leave the API running in Docker, and run the site on your machine, so that it reloads on every change:

```bash
docker compose up -d --wait api
npm ci
npm run dev
```

The site is then at <http://localhost:5173>.

## Check your changes

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
```

The end-to-end tests open the site of `docker compose up` in a real browser:

```bash
npx playwright install --with-deps chromium # once, asks for the administrator password
docker compose up -d --wait
npm run test:e2e
```

Every pull request goes through the same checks, then builds, starts and scans the image on both architectures.

## Documentation

- [Deployment](docs/deployment.md): everything needed to write the manifests
- [GitHub settings](docs/github-settings.md) the delivery relies on
- [Specification of the screens](design/SPEC.md), with their pictures in `design/screens`
- [Working rules](CLAUDE.md), for contributors and coding agents

## License

[MIT](LICENSE)
