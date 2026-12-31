# WDAWT – front end

_What Drugs Are We Taking_. The name is a joke: the site is about **food supplements**. Users list the supplements they take, each with its photo or an image of the site, compose their meals, write their workouts and put them in days, with their calories, carbs, protein, fibre and fat. They note what they really lifted, and follow each exercise with charts of their own, which nobody else sees. Anyone can browse their programs, and the site warns them one week before a supplement runs out. It can also send them an e-mail earlier, and put the day in Apple Calendar or in Outlook. Members also note how they feel, every day or every week, with their weight if they want, and choose whether the other members can read it. They follow it all with charts of their own, which nobody else sees either. They suggest ideas and report bugs, and vote for those of the others.

This repository contains the site. The API lives in [WDAWT/back](https://github.com/WDAWT/back).

## Run it

You need Docker.

```bash
docker compose up
```

This builds the site from the branch you are on, and starts it with the published API, PostgreSQL, the S3 storage and a mailbox. Then open <http://localhost:3000>.

No e-mail leaves your machine: the mailbox keeps them all, at <http://localhost:8125>. This is where the links to confirm an address and to choose another password arrive, and the restock e-mails. These leave every day at 8:00 in Paris. An admin can send them at once, with `POST /api/v1/admin/jobs/restock-emails` in the documentation of the API.

The documentation of the API is at <http://localhost:8100/docs>. The data and the ports are not those of `WDAWT/back`, so both can run at the same time.

To create an admin, leave `docker compose up` running and type this in another terminal:

```bash
docker compose exec api python -m src.entrypoints.cli create-admin --email admin@example.com --username Admin
```

After switching to another branch, stop with Ctrl+C and run the same command again: the site is rebuilt every time. `docker compose down` removes the containers and keeps the data. Add `-v` to delete the data too.

## Work on the code

You also need [Node.js](https://nodejs.org), in the version of `.nvmrc` or at least 24.15. Leave the API running in Docker, and run the site on your machine, so that it reloads on every change:

```bash
docker compose up -d --wait api
npm ci
npm run dev
```

The site is then at <http://localhost:5173>.

The 3,323 foods of the search come from the Ciqual table 2025 of Anses. The API brings them, there is nothing to import.

The types of the API are generated from the one that runs in Docker. After changing its version in `docker-compose.yml`, generate them again:

```bash
npm run api:types
```

## Check your changes

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
```

Two other commands need a real browser. Install it once, which asks for the administrator password:

```bash
npx playwright install --with-deps chromium
```

- `npm run test:e2e` uses the site and the API of `docker compose up`. It leaves a few accounts there, whose names start with `Test`, and some ideas and bugs. Some of these accounts are admins. It also resets the count of the e-mails of the day, which the API limits.
- `npm run screens` compares the site with the pictures of `design/screens`, pixel by pixel. It needs nothing else. `.screens` then holds the pages of the site, with what differs in red.

Every pull request goes through the same checks, then builds, starts and scans the image on both architectures.

## Documentation

- [Deployment](docs/deployment.md): everything needed to write the manifests
- [GitHub settings](docs/github-settings.md) the delivery relies on
- [Specification of the screens](design/SPEC.md), with their pictures in `design/screens`. `design/prototype.html` shows those of v0.7 in a browser, without a server
- [Working rules](CLAUDE.md), for contributors and coding agents

## License

[MIT](LICENSE)
