# Infrastructure: deploying the API (T11)

Production for the API: **Cloud Run** (us-east4, 0 to 2 instances) + **Neon** Postgres
(AWS us-east-1) + **Secret Manager**, deployed by GitHub Actions after CI passes on `main`.

| File | What it is |
| --- | --- |
| [`../apps/api/Dockerfile`](../apps/api/Dockerfile) | Multi-stage image: production dependencies only, runs as a non-root user |
| [`gcp-setup.sh`](gcp-setup.sh) | One-time Google Cloud setup (safe to re-run) |
| [`cloud-run.env.yaml`](cloud-run.env.yaml) | Non-secret settings for the service |
| [`../.github/workflows/deploy-api.yml`](../.github/workflows/deploy-api.yml) | Migrate → build → push → deploy → smoke test |

## One-time setup

### 1. Neon (database)

1. Sign up at [neon.tech](https://neon.tech) (Free plan).
2. Create a project named `agency-portal`, Postgres **16**, region **AWS US East 1 (N. Virginia)**.
3. On the dashboard, open **Connect**. Copy two connection strings:
   - **Pooled** (the host contains `-pooler`): the app uses this.
   - **Direct** (turn "Connection pooling" off): migrations use this.

Keep them in your password manager, not in a file in the repo.

### 2. Google Cloud CLI

```bash
brew install --cask google-cloud-sdk
gcloud auth login
gcloud billing accounts list        # note the ACCOUNT_ID of your billing account
```

### 3. Run the setup script

Pick a globally unique project ID (for example `agency-portal-<something>`), then:

```bash
PROJECT_ID=agency-portal-xxxx BILLING_ACCOUNT=XXXXXX-XXXXXX-XXXXXX bash infra/gcp-setup.sh
```

It creates the project, Artifact Registry, two service accounts (deployer and runtime),
keyless GitHub login limited to this repository, the secrets (it asks you to paste the
two Neon strings; the JWT secret is generated), and a **$5 monthly budget alert**.
At the end it prints the values for the next step.

### 4. GitHub settings

Repo → **Settings → Secrets and variables → Actions**:

- **Variables:** `GCP_PROJECT_ID`, `GCP_WIF_PROVIDER`, `GCP_DEPLOY_SA`, `GCP_RUNTIME_SA`
- **Secret:** `NEON_DIRECT_URL`

### 5. Email (Gmail)

Use a Gmail account with 2-Step Verification and create an app password at
https://myaccount.google.com/apppasswords. Then store it in Secret Manager:

```bash
PROJECT_ID=<your-project-id> bash infra/mail-secrets.sh
```

Run it again whenever the app password changes, then redeploy. Do this **before** the
first deploy: Cloud Run refuses to start if a secret is missing.

### 6. First deploy

GitHub → **Actions → Deploy API → Run workflow**. After that, every green CI run on
`main` deploys automatically. The URL is shown under Cloud Run in the Google Cloud console.

## Costs

Scale-to-zero means the service costs nothing while idle; the first request after a quiet
period takes a few seconds (cold start). Neon also sleeps after 5 minutes idle.
The budget alert emails you at 50%, 90% and 100% of $5. An alert doesn't stop spending,
so check the email if one arrives.

## Not set up yet (placeholders in `cloud-run.env.yaml`)

- **S3** bucket and keys: T25
