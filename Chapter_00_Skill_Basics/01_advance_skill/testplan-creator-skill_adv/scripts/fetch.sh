#!/usr/bin/env bash
set -euo pipefail

usage() {
  printf 'Usage: %s <JIRA-ISSUE-KEY>\n' "${0##*/}" >&2
  printf 'Set JIRA_BASE_URL, JIRA_EMAIL, and JIRA_TOKEN before running.\n' >&2
}

if [[ $# -ne 1 ]]; then
  usage
  exit 2
fi

issue_key=$1
if [[ ! $issue_key =~ ^[A-Za-z][A-Za-z0-9_]*-[0-9]+$ ]]; then
  printf 'Invalid Jira issue key: %s\n' "$issue_key" >&2
  usage
  exit 2
fi

: "${JIRA_BASE_URL:?Set JIRA_BASE_URL to your Jira site URL (for example, https://company.atlassian.net)}"
: "${JIRA_EMAIL:?Set JIRA_EMAIL to your Atlassian account email}"
: "${JIRA_TOKEN:?Set JIRA_TOKEN to your Jira API token}"

base_url=$JIRA_BASE_URL
while [[ $base_url == */ ]]; do
  base_url=${base_url%/}
done

if [[ $base_url != https://* ]]; then
  printf 'JIRA_BASE_URL must use HTTPS.\n' >&2
  exit 2
fi

escape_curl_config() {
  local value=$1
  value=${value//\\/\\\\}
  value=${value//\"/\\\"}
  printf '%s' "$value"
}

auth_user=$(escape_curl_config "$JIRA_EMAIL")
auth_token=$(escape_curl_config "$JIRA_TOKEN")

printf 'user = "%s:%s"\n' "$auth_user" "$auth_token" |
  curl --config - \
    --fail-with-body \
    --silent \
    --show-error \
    --header 'Accept: application/json' \
    --url "${base_url}/rest/api/3/issue/${issue_key}"
