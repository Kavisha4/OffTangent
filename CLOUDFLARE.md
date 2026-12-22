# Off Tangent on Cloudflare Pages

The production Pages project is `offtangent`. Its Functions use the D1 binding `DB` for member profiles, saved CFPs and login sessions. Google Identity Services uses a public Web client ID and the server verifies Google's ID tokens. The current flow requires no Google client secret.

## Local development

Run `npm ci` and `sh pages/build.sh` from the repository root. From the `pages` directory:

```sh
cp .dev.vars.example .dev.vars
npx wrangler d1 execute off-tangent-members --local --file ../database/setup.sql
npx wrangler pages dev ../dist
```

Set GOOGLE_CLIENT_ID in pages/.dev.vars to your development client ID. Add the exact local origin printed by Wrangler to the client's authorized JavaScript origins. Rebuild after source changes. The local database is separate from production.

## Production

The Pages configuration in pages/wrangler.jsonc contains the public client ID and D1 binding identifier. Neither grants access to the account. The authorized production JavaScript origin in Google Cloud is https://offtangent.pages.dev.

From the repository root:

```sh
npm ci
sh pages/build.sh
cd pages
npx wrangler login
npx wrangler d1 execute off-tangent-members --remote --file ../database/setup.sql
npx wrangler pages deploy ../dist --project-name offtangent --branch main --force
```

## Secrets

Store future server-side API keys in Cloudflare Pages → offtangent → Settings → Variables and Secrets. Select the target environment, choose **Secret**, save and redeploy. Read the value inside the Function through its env binding. Locally, use the ignored pages/.dev.vars file. Add only placeholder values to the example file.

For GitHub Actions deployments, put the scoped Cloudflare deployment token in GitHub Actions secrets as CLOUDFLARE_API_TOKEN. Keep secrets out of VITE_ variables, browser code, public assets, database exports and repository history.

[Cloudflare Pages bindings and secrets](https://developers.cloudflare.com/pages/functions/bindings/)

## Team staging

Push a candidate commit to the staging branch to deploy it at https://staging.offtangent.pages.dev. The preview DB binding points to off-tangent-staging. All Pages preview branches share that preview database. Google sign-in requires the exact stable staging URL in the Google Web client's authorized JavaScript origins. The preview currently uses the existing public client ID. A separate development client can be selected in env.preview.vars.

Browser testers need only the staging URL and their Google account. If the Google OAuth audience is in testing mode, list each tester under Audience → Test users. Developers running locally can copy pages/.dev.vars.example into pages/.dev.vars and specify a client authorized for their local origin.

For automated deployment, create GitHub environments named staging and production under Settings → Environments. Store CLOUDFLARE_API_TOKEN as an environment secret in each environment. Use a token scoped to this Cloudflare account with Cloudflare Pages Edit and D1 Edit. Configure a production reviewer if desired. Pushes to staging and main trigger their respective deployments. A workflow can also be run manually after configuring its token. Keep any future runtime secrets in the corresponding Cloudflare Pages Preview or Production environment.
