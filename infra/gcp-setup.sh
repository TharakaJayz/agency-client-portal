#!/usr/bin/env bash
# One-time Google Cloud setup for the API (T11). Read it first, then run:
#   PROJECT_ID=<your-project-id> BILLING_ACCOUNT=<id> bash infra/gcp-setup.sh
# Safe to re-run: existing resources are kept.
set -euo pipefail

: "${PROJECT_ID:?Set PROJECT_ID}"
: "${BILLING_ACCOUNT:?Set BILLING_ACCOUNT (gcloud billing accounts list)}"
REGION=us-east4
REPOSITORY=agency
GITHUB_REPO=TharakaJayz/agency-client-portal
DEPLOY_SA=github-deployer
RUNTIME_SA=agency-api-runtime
POOL=github
PROVIDER=github-actions

echo "1/7 Project and billing"
gcloud projects describe "$PROJECT_ID" >/dev/null 2>&1 || gcloud projects create "$PROJECT_ID" --name="Agency Client Portal"
gcloud billing projects link "$PROJECT_ID" --billing-account="$BILLING_ACCOUNT"
gcloud config set project "$PROJECT_ID"
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')

echo "2/7 APIs"
gcloud services enable run.googleapis.com artifactregistry.googleapis.com \
  secretmanager.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  cloudbilling.googleapis.com billingbudgets.googleapis.com

echo "3/7 Artifact Registry (Docker images)"
gcloud artifacts repositories describe "$REPOSITORY" --location="$REGION" >/dev/null 2>&1 \
  || gcloud artifacts repositories create "$REPOSITORY" --repository-format=docker --location="$REGION"

echo "4/7 Service accounts: one deploys (GitHub), one runs the API (least privilege)"
for SA in "$DEPLOY_SA" "$RUNTIME_SA"; do
  gcloud iam service-accounts describe "$SA@$PROJECT_ID.iam.gserviceaccount.com" >/dev/null 2>&1 \
    || gcloud iam service-accounts create "$SA"
done
for ROLE in roles/run.admin roles/artifactregistry.writer; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" --condition=None --quiet \
    --member="serviceAccount:$DEPLOY_SA@$PROJECT_ID.iam.gserviceaccount.com" --role="$ROLE" >/dev/null
done
# The deployer may act as the runtime account (needed by `gcloud run deploy --service-account`)
gcloud iam service-accounts add-iam-policy-binding "$RUNTIME_SA@$PROJECT_ID.iam.gserviceaccount.com" \
  --member="serviceAccount:$DEPLOY_SA@$PROJECT_ID.iam.gserviceaccount.com" --role=roles/iam.serviceAccountUser >/dev/null

echo "5/7 Keyless GitHub login (Workload Identity Federation), limited to this repo"
gcloud iam workload-identity-pools describe "$POOL" --location=global >/dev/null 2>&1 \
  || gcloud iam workload-identity-pools create "$POOL" --location=global
gcloud iam workload-identity-pools providers describe "$PROVIDER" --location=global --workload-identity-pool="$POOL" >/dev/null 2>&1 \
  || gcloud iam workload-identity-pools providers create-oidc "$PROVIDER" --location=global \
    --workload-identity-pool="$POOL" --issuer-uri="https://token.actions.githubusercontent.com" \
    --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
    --attribute-condition="assertion.repository == '$GITHUB_REPO'"
gcloud iam service-accounts add-iam-policy-binding "$DEPLOY_SA@$PROJECT_ID.iam.gserviceaccount.com" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/$POOL/attribute.repository/$GITHUB_REPO" >/dev/null

echo "6/7 Secrets (values are read from your terminal, never stored in the repo)"
create_secret() {
  local NAME=$1 PROMPT=$2 VALUE
  if gcloud secrets describe "$NAME" >/dev/null 2>&1; then echo "  $NAME exists (kept)"; return; fi
  read -r -s -p "  $PROMPT: " VALUE; echo
  printf '%s' "$VALUE" | gcloud secrets create "$NAME" --data-file=- --replication-policy=automatic >/dev/null
}
create_secret database-url "Neon POOLED connection string"
create_secret direct-url "Neon DIRECT connection string"
if ! gcloud secrets describe jwt-access-secret >/dev/null 2>&1; then
  openssl rand -base64 48 | tr -d '\n' | gcloud secrets create jwt-access-secret --data-file=- --replication-policy=automatic >/dev/null
  echo "  jwt-access-secret generated"
fi
for NAME in database-url direct-url jwt-access-secret; do
  gcloud secrets add-iam-policy-binding "$NAME" --role=roles/secretmanager.secretAccessor \
    --member="serviceAccount:$RUNTIME_SA@$PROJECT_ID.iam.gserviceaccount.com" >/dev/null
done

echo "7/7 Budget alert: email at 50%, 90% and 100% of \$5 a month"
if ! gcloud billing budgets list --billing-account="$BILLING_ACCOUNT" --format='value(displayName)' | grep -qx "agency-portal"; then
  gcloud billing budgets create --billing-account="$BILLING_ACCOUNT" --display-name="agency-portal" \
    --budget-amount=5USD --filter-projects="projects/$PROJECT_ID" \
    --threshold-rule=percent=0.5 --threshold-rule=percent=0.9 --threshold-rule=percent=1.0
fi

cat <<OUT

Done. Add these to GitHub (repo → Settings → Secrets and variables → Actions):
  Variables:
    GCP_PROJECT_ID   = $PROJECT_ID
    GCP_WIF_PROVIDER = projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/$POOL/providers/$PROVIDER
    GCP_DEPLOY_SA    = $DEPLOY_SA@$PROJECT_ID.iam.gserviceaccount.com
    GCP_RUNTIME_SA   = $RUNTIME_SA@$PROJECT_ID.iam.gserviceaccount.com
  Secret:
    NEON_DIRECT_URL  = the Neon direct connection string (for migrations in the workflow)
OUT
