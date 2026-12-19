# Website development and releases

Open a pull request against `main` and review its Alternate Clouds preview before merging. Production uses the exact image that passed preview verification. A merge that changes the reviewed files needs a new preview.

## Start a change

Create a branch from the current `main` and keep the change focused. Include tests and documentation where relevant. For a visual change, include desktop and mobile screenshots in the pull request.

Use descriptive branch names and small commits following the [contribution guidelines](CONTRIBUTING.md#commit-messages). If the change needs a version bump, follow [Semantic Versioning](https://semver.org/) and include the version and changelog edits in the PR so the preview covers them.

## Local checks

To reproduce [Check Alternate Clouds preview](.github/workflows/preview.yml), use Node.js 22 and run these commands from the repository root.

```bash
npm ci
./node_modules/.bin/vitest run
node --test .github/scripts/alternate-clouds.checks.mjs
```

The [Dockerfile](Dockerfile) builds the standalone Next.js application with Node.js 20 and pnpm 10.12.1. When updating dependencies, keep both lockfiles current. See [local setup](README.md#setup) for the pnpm build.

## Review a pull request

1. Open a non-draft PR against `main` from a branch in `alternatefutures/web-alternatefutures.ai`. **Check Alternate Clouds preview** runs on opening, reopening, new commits and marking a draft ready. The check verifies that the triggering account has write, maintain or admin access to the repository.
2. After a successful check, [Release website on Alternate Clouds](.github/workflows/deploy-production.yml) runs in preview mode. The workflow on `main` checks that the triggering user has write, maintain or admin access and that the checked commit is still the open PR's head. It builds the image in a separate job from the one that uses the cloud token.
3. In GitHub Actions, open the **Release website on Alternate Clouds** run for that preview. Follow the verified website link in the summary. Check the changed pages, keyboard navigation, mobile layout and browser console. A passing test run alone does not confirm that a preview is live.
4. Merge once review is complete and the preview is still active. Keep the branch up to date with `main`. If the base changes or a conflict resolution modifies files, update the branch and review the resulting preview again.

Preview URLs are public. The preview service has no application environment variables and sends a `noindex` header. Keep private drafts, credentials and personal data out of the image. Each preview deployment has a **120-minute runtime limit and a $1 budget cap**. The preview can stop before the two hours are up.

## How production verification works

A push to `main` starts **Release website on Alternate Clouds** in promotion mode. The workflow checks that the commit is still at the tip of `main`. Two identifiers connect a preview to a production release.

| Identifier | What the workflow verifies |
| --- | --- |
| Git tree SHA | The merged files must match the previewed files exactly. A clean merge or squash can change the commit SHA while preserving the tree. |
| Container image digest | The live preview and the production deployment must use the same `ghcr.io/alternatefutures/web-alternatefutures.ai@sha256:…` image. Promotion skips the build job. |

The release workflow looks for the `preview-<tree SHA>` artifact from a successful preview run of the protected release workflow. Its `receipt.json` records `tree`, `imageDigest`, `serviceId` and `deploymentId`. GitHub keeps the artifact for two days. The release still requires the recorded preview deployment to be active, even while the receipt is available.

[The release script](.github/scripts/alternate-clouds.mjs) checks the selected service, preview limits and image, then requests the following paths on the preview before updating production through the Alternate Clouds GraphQL API.

- `/af-release.txt` must contain the exact Git tree SHA embedded during the image build.
- `/` and `/blog` must include a heading and the Alternate Futures name.
- `/blog/rss.xml` must return an RSS feed with at least one item.

Every request must return HTTP 200. Preview responses must also include `X-Robots-Tag` with `noindex`. The script checks for an active production deployment with the expected digest and repeats the content checks on [www.alternatefutures.ai](https://www.alternatefutures.ai) and [alternatefutures.ai](https://alternatefutures.ai). Both domains keep their existing DNS records.

To verify a release independently, compare the digest in the preview receipt with the image on the **active deployment** in Alternate Clouds. At the released commit, `git rev-parse 'HEAD^{tree}'` should match the value served by [www](https://www.alternatefutures.ai/af-release.txt) and [the apex domain](https://alternatefutures.ai/af-release.txt).

## First release or expired preview

Use this sequence when first enabling the workflows, when the preview has expired, or when the merged tree differs from the PR head. Select `main` for **both** manual runs.

1. Run **Check Alternate Clouds preview** from GitHub Actions, or use `gh workflow run preview.yml --ref main`.
2. Wait for the check and the automatic follow-up **Release website on Alternate Clouds** preview run to succeed. Review the URL in the follow-up run summary.
3. Run **Release website on Alternate Clouds** manually, or use `gh workflow run deploy-production.yml --ref main`. Confirm that production verification succeeds for both domains.

A matching live preview can be reused. To renew an expired preview, wait for the previous deployment to close. The manual check can start a fresh deployment once all earlier attempts for that preview show `CLOSED` or `PERMANENTLY_FAILED`.

If `main` advances during these steps, check the new tree before releasing it. If a production deployment times out, inspect the active deployment and image in Alternate Clouds before retrying. A timeout can occur after the provider accepts the deployment. To roll back a change, open a revert PR against `main` and follow the same review and verification process.

## Maintainer setup

Configure the GitHub `production` environment for the release job. The website service must already be active on port 3000 with the slug `alternate-futures-website` and both production hostnames.

| Setting | Value |
| --- | --- |
| Secret `AF_TOKEN` | Alternate Clouds personal access token with permission to manage services and deployments in the website project. |
| Variable `AF_ORG_ID` | The Alternate Futures team organization, `MJ2XOZuDV31PX55QFth9D`. |
| Variable `AF_PROJECT_ID` | The team project that owns the website service. |
| Variable `AF_SERVICE_ID` | The existing production website service ID. |
| Variable `AF_PREVIEWS_ENABLED` | Defaults to `true`. Set to `false` to prevent new paid previews. |

The image job uses GitHub's built-in token to publish to GitHub Container Registry. Keep the Alternate Clouds token in the protected release environment and out of PR checks, Docker build arguments and preview containers.

## Related documentation

- [Contribution guidelines](CONTRIBUTING.md)
- [Governance](GOVERNANCE.md)
- [Security policy](SECURITY.md)
- [Change history](CHANGELOG.md)
