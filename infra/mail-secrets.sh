#!/usr/bin/env bash
# Stores the Gmail login in Secret Manager (T14). Values are read from your terminal,
# never stored in the repo. Run it again after changing the app password:
#   PROJECT_ID=<your-project-id> bash infra/mail-secrets.sh
set -euo pipefail

: "${PROJECT_ID:?Set PROJECT_ID}"
RUNTIME_SA="agency-api-runtime@$PROJECT_ID.iam.gserviceaccount.com"

read -r -p "Gmail address: " ADDRESS
read -r -s -p "App password (16 characters, hidden while you type): " PASSWORD; echo
PASSWORD=${PASSWORD// /} # Google shows it in groups of four

[[ "$ADDRESS" == *@*.* ]] || { echo "That isn't an email address." >&2; exit 1; }
[[ ${#PASSWORD} -eq 16 ]] || { echo "An app password has 16 characters. This one has ${#PASSWORD}." >&2; exit 1; }

save_secret() {
  local NAME=$1 VALUE=$2
  gcloud secrets describe "$NAME" --project "$PROJECT_ID" >/dev/null 2>&1 \
    || gcloud secrets create "$NAME" --project "$PROJECT_ID" --replication-policy=automatic
  printf '%s' "$VALUE" | gcloud secrets versions add "$NAME" --project "$PROJECT_ID" --data-file=- >/dev/null
  gcloud secrets add-iam-policy-binding "$NAME" --project "$PROJECT_ID" \
    --role=roles/secretmanager.secretAccessor --member="serviceAccount:$RUNTIME_SA" >/dev/null
  echo "  $NAME saved"
}
save_secret smtp-user "$ADDRESS"
save_secret smtp-pass "$PASSWORD"
save_secret mail-from "Agency Portal <$ADDRESS>"

echo "Done. The API picks up new values on its next deploy."
