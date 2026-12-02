# Contributing

English | [简体中文](./CONTRIBUTING.zh-CN.md)

Thanks for your interest in linsql. This document describes the branch model, commit conventions, and protection rules for the `main` branch.

## Branch Model

We use a lightweight trunk-based model, with `main` as the only long-lived branch:

| Branch | Purpose | Notes |
|---|---|---|
| `main` | The only long-lived branch | Always buildable and releasable; protected; direct pushes are not allowed |
| `feat/<short-description>` | New features | Branched from `main`; deleted after merge |
| `fix/<short-description>` | Bug fixes | Branched from `main`; deleted after merge |
| `docs/<short-description>` | Documentation | Branched from `main`; deleted after merge |
| `refactor/<short-description>` | Refactoring | Branched from `main`; deleted after merge |
| `chore/<short-description>` | Build, dependencies, misc | Branched from `main`; deleted after merge |

- Use lowercase English words and hyphens in branch names, e.g. `feat/subquery-support` or `fix/between-array-parse`.
- There is no long-lived `develop` branch; `main` is the single integration branch for normal development.
- When maintaining multiple major versions simultaneously (e.g. 0.x after 1.0), add `release/<major>.x` branches as needed.

## Large Refactors

For a large, long-running refactor (architecture rewrite or breaking API changes), create a long-lived `next` branch from `main` instead of accumulating changes in a short-lived branch:

```sh
git switch main
git pull
git switch -c next
git push -u origin next
```

- Create short-lived branches from `next` (e.g. `refactor/query-core`) and target PRs at `next`.
- CI runs on `next` as well; publish pre-releases from `next` under the npm `next` dist-tag (e.g. `1.0.0-alpha.1`).
- When the refactor is complete, merge `next` into `main` with a **merge commit or rebase merge** (do not squash), then tag the major version and delete `next`.
- If the current release line still needs patches during the refactor, create `release/<major>.x` from `main` for fixes only.

## Development Workflow

1. Fork the repository (maintainers may create branches in the repository directly).
2. Create a short-lived branch from the latest `main`:
   ```sh
   git switch main
   git pull
   git switch -c feat/your-feature
   ```
3. Make your changes and add or update test cases under `test/`.
4. Push your branch and open a Pull Request targeting `main` after local checks pass.
5. PRs are merged with **Squash merge** to keep the `main` history linear; delete the source branch after merging.

## Commit Message Convention

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

[optional body]

[optional footer]
```

Common `type` values:

| type | Description |
|---|---|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation change |
| `refactor` | Refactoring (no behavior change) |
| `test` | Test-related change |
| `chore` | Build, dependencies, tooling, etc. |
| `perf` | Performance improvement |

Examples:

```
feat(query): support subqueries
fix(where): fix parsing error when between receives an array
docs: add join usage
chore(release): 0.1.16
```

For breaking changes, add a footer:

```
BREAKING CHANGE: remove the xxx method
```

## CI and Merge Requirements

Every PR and every push to `main` or `next` runs the [CI workflow](.github/workflows/ci.yml), which:

1. Installs dependencies with `npm ci`
2. Runs Jest tests with `npm test`
3. Builds with Rollup using `npm run build`

A PR can be merged only when:

- All CI checks pass
- At least 1 approving review from a maintainer
- No conflicts with `main`

## Maintainers: `main` Branch Protection

In the GitHub repository, go to **Settings → Branches → Add branch protection rule** and configure `main` as follows:

- **Branch name pattern**: `main`
- Enable **Require a pull request before merging**
  - Require approvals: `1`
  - Dismiss stale pull request approvals when new commits are pushed
- Enable **Require status checks to pass before merging**
  - Add the status check: `build-test`
  - Enable Require branches to be up to date before merging
- Enable **Require linear history** (works with Squash merge)
- Enable **Do not allow bypassing the above settings** (choose whether to include administrators based on your team)
- Disallow **force pushes** and **deletions**

Configure the same `build-test` status check for the `next` branch; requiring an approving review there is optional. The `next` → `main` merge is the exception to the linear-history rule and requires a merge commit or rebase merge, as described in [Large Refactors](#large-refactors).

Maintainers should not push feature code directly to `main` either; urgent fixes also go through a `fix/*` branch and PR so that CI coverage and change traceability are preserved.

## Versions and Tags

- Versions follow [SemVer](https://semver.org/): fixes → patch, features → minor, breaking changes → major.
- Tag each release on `main` as `v<version>` (e.g. `v0.1.16`) and push the tag:
  ```sh
  git push origin main --follow-tags
  ```
- Pre-release versions use suffixes such as `-0` or `-beta.1` and are published under the npm `next` dist-tag so that `latest` is not affected.
