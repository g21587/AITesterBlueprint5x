#!/usr/bin/env bash
# Fetch a Jira issue as JSON. Usage: ./fetch.sh VOC-1234
# Needs env: JIRA_BASE_URL (e.g. https://yourco.atlassian.net), JIRA_EMAIL, JIRA_TOKEN
set -euo pipefail

if [[ $# -ne 1 || ! $1 =~ ^[A-Za-z][A-Za-z0-9_]*-[0-9]+$ ]]; then
  printf 'Usage: %s <ISSUE-KEY>\n' "${0##*/}" >&2
  exit 2
fi

KEY=$1
: "${JIRA_BASE_URL:?set JIRA_BASE_URL}"
: "${JIRA_EMAIL:?set JIRA_EMAIL}"
: "${JIRA_TOKEN:?set JIRA_TOKEN}"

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
    --header "Accept: application/json" \
    --url "${base_url}/rest/api/3/issue/${KEY}?fields=summary,description,issuetype,priority,components,labels,fixVersions,issuelinks,attachment" |
  jq '{
    key: .key,
    summary: .fields.summary,
    type: .fields.issuetype.name,
    priority: .fields.priority.name,
    components: [.fields.components[]?.name],
    labels: .fields.labels,
    fixVersions: [.fields.fixVersions[]?.name],
    description: .fields.description,
    links: [.fields.issuelinks[]? | {type: .type.name, key: (.outwardIssue.key // .inwardIssue.key)}],
    attachments: [.fields.attachment[]? | .filename]
  }'