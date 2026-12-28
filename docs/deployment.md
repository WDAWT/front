# Deployment

Everything needed to write the Kubernetes manifests of the site.

## Image

`ghcr.io/wdawt/front`, for `linux/amd64` and `linux/arm64`. The tags are built like those of the API:

|                            | `dev`                                                               | `prod`              |
| -------------------------- | ------------------------------------------------------------------- | ------------------- |
| Published by               | a merge into `develop`                                              | a merge into `main` |
| Unique tag, to deploy      | `dev-20270115143000-a1b2c3d` (UTC date and short SHA of the commit) | `0.1.0`             |
| Moving tag, for manual use | `dev`                                                               | `latest`            |

`GET /health/live` returns the version that is running.

## Container

The image only holds files and nginx, which serves them on port `8080`. It only writes in `/dev/shm`, which every container has, and needs no Linux capability:

```yaml
ports:
  - containerPort: 8080
env:
  - name: API_URL
    value: https://api-wdawt-dev.coak.fr
securityContext:
  runAsNonRoot: true
  runAsUser: 10001
  runAsGroup: 10001
  readOnlyRootFilesystem: true
  allowPrivilegeEscalation: false
  capabilities:
    drop: [ALL]
  seccompProfile:
    type: RuntimeDefault
livenessProbe:
  httpGet:
    path: /health/live
    port: 8080
readinessProbe:
  httpGet:
    path: /health/live
    port: 8080
```

## Environment variables

| Variable  | Secret | Value                                                                                                                         |
| --------- | ------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `API_URL` |        | Public address of the API, without a slash at the end. Browsers call it, so an address internal to the cluster does not work. |

The container stops at once when it is missing. The image already contains its version: do not set `APP_VERSION`.

The API must accept the address of the site: add it to its `CORS_ORIGINS`.

## Version of the API

Deploy the API first, then the site: a version of the site needs an API of the same version or later. The site 0.7.0 asks for the exercises, the validated workouts and the charts, which the API 0.6.0 does not know: « Ma progression » and « Mes exercices » would show an error, and so would the sheet of every workout of its owner. The other way round is fine, the site 0.6.0 works with the API 0.7.0. Do not keep it for long: editing a workout there loses the ranges of repetitions, such as « 8-12 ».

## Links of the e-mails

The API sends e-mails that lead to three pages of the site on their own, `/reset-password`, `/confirm-email` and `/calendar`, and to the profile and the settings of the member. Its `SITE_URL` must be the public address of the site, without a slash at the end, and each environment has its own. The token of the link comes after a `#`: browsers do not send it, so it never appears in the logs of nginx or of the ingress.

## Calendars

A calendar reads `/calendars/<token>.ics` on the API, not on the site. Outlook and iCloud read it from their own servers: they need the public address of the API, in `API_URL`. Without `https`, or on a private network, only the devices of this network can subscribe. The site opens `webcal://` and Outlook with links: nothing has to be allowed in its security policy.

## Ingress

One host for the site, with everything sent to port `8080`. Nothing goes through the site to reach the API or the pictures: browsers call them directly.

## Argo CD Image Updater

The settings are those of the API, with `ghcr.io/wdawt/front` as the name of the image:

|        | Strategy       | Tags to follow             |
| ------ | -------------- | -------------------------- |
| `dev`  | `alphabetical` | `^dev-\d{14}-[0-9a-f]{7}$` |
| `prod` | `semver`       | `^\d+\.\d+\.\d+$`          |
