SECRETS_SYNC = powershell -NoProfile -ExecutionPolicy Bypass -File scripts/sync-secrets.ps1 -Prefix /eduvia/eduvia-web -Region eu-north-1

.PHONY: push-secrets pull-secrets list-secrets

push-secrets:
	$(SECRETS_SYNC) push

pull-secrets:
	$(SECRETS_SYNC) pull

list-secrets:
	$(SECRETS_SYNC) list
