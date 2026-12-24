# GitHub settings

The settings the delivery relies on, the same as those of `WDAWT/back`. They are already applied.

- **Branches.** `develop` only accepts the squash of a pull request that is up to date, and `main` the merge commit of a pull request. Both require all the jobs of the pull request, and refuse a force push or a deletion. The rules are in `.github/rulesets`:

  ```bash
  gh api --method POST repos/WDAWT/front/rulesets --input .github/rulesets/develop.json
  gh api --method POST repos/WDAWT/front/rulesets --input .github/rulesets/main.json
  ```

- **Squash message.** The title of the pull request, from which the version and the changelog are computed:

  ```bash
  gh api --method PATCH repos/WDAWT/front \
    -f squash_merge_commit_title=PR_TITLE \
    -f squash_merge_commit_message=BLANK \
    -F allow_rebase_merge=false
  ```

- **Image visibility.** GitHub creates the image as private on its first publication, and only the website can change it: [package settings](https://github.com/orgs/WDAWT/packages/container/front/settings) → Danger Zone → Change visibility → Public.

The names of the jobs in `.github/workflows` are those of the required checks. Renaming one blocks every pull request until the rules change too.
