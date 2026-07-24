# presentations.birlla.com

Static site that publishes LLM-generated HTML presentations.

## Publish a new presentation

1. Save the presentation as a single `.html` file (make sure it has a `<title>` tag).
2. Drop it into `presentations/`.
3. Commit and push to `main`.

```bash
cp ~/Downloads/my-presentation.html presentations/
git add presentations/my-presentation.html
git commit -m "feat: add my-presentation"
git push
```

GitHub Actions rebuilds the listing and redeploys automatically. The new presentation appears on the homepage within a minute or two.

## Preview locally

```bash
node scripts/build-manifest.mjs
python3 -m http.server 8000
```

Then open http://localhost:8000.

## One-time setup

### 1. GitHub repo + Pages

1. Push this directory to a new GitHub repo (e.g. `birlla/presentations`).
2. In the repo, go to **Settings → Pages** and set **Source** to "GitHub Actions".
3. Push to `main` — the workflow in `.github/workflows/deploy.yml` builds and deploys automatically.

### 2. Custom domain (presentations.birlla.com)

1. In **Settings → Pages → Custom domain**, enter `presentations.birlla.com` and save (this keeps the `CNAME` file in sync).
2. At your DNS provider for `birlla.com`, add:

   | Type  | Name            | Value                  |
   |-------|-----------------|-------------------------|
   | CNAME | presentations   | `<your-username>.github.io` |

3. Wait for DNS to propagate, then enable **Enforce HTTPS** in the Pages settings once the certificate is issued.
