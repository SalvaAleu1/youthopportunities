# Youth Opportunities — GitHub feed integration

## Data-flow contract

The intended flow is one-way:

`ChatGPT Watch / approved discovery → GitHub → website → Book1 importer → existing Apps Script publisher → Facebook`

- `opportunities-feed.json` is the canonical feed for opportunities originating from GitHub.
- The feed MUST NOT be generated from Book1 and MUST NOT contain rows copied from Book1.
- Book1 imports this feed; it must never commit records back to this repository.
- Existing Book1 columns and the existing Facebook publisher remain unchanged.
- Do not add GitHub Actions workflows for hourly runtime or deployment. The existing deployment connector is expected to deploy source changes from GitHub.
- The website continues reading Book1 and merges the GitHub feed, with duplicate suppression by normalized application URL or title + organization.
- Never publish an unverified opportunity. Verify official source, deadline, eligibility, funding/benefits, and application link. Reject expired or unverifiable listings. Keep South Sudan eligibility prioritization internal and out of public captions.

## Feed schema

```json
{
  "schema_version": 1,
  "description": "GitHub-origin opportunities only.",
  "generated_at": "ISO-8601 timestamp",
  "opportunities": [
    {
      "id": "gh-<stable-unique-id>",
      "category": "Scholarship",
      "title": "Opportunity title",
      "organization": "Official organizer",
      "opening_date": "2026-10-15",
      "deadline": "2027-01-31",
      "description": "Verified summary",
      "eligibility": "Eligibility as stated by the official source",
      "benefits": "Verified benefits",
      "apply_link": "https://official.example/apply",
      "country": "Global",
      "funding": "Fully funded",
      "source_url": "https://official.example/announcement",
      "website_url": "https://youthopp.yifoss.org/opportunities/<id>/<slug>",
      "verified": true,
      "verified_at": "ISO-8601 timestamp"
    }
  ]
}
```

## Importer requirements (manual Apps Script work still required)

1. Fetch `https://youthopp.yifoss.org/opportunities-feed.json`.
2. Import only feed records with `verified: true`, valid official `source_url` and HTTPS `apply_link`, and non-expired deadlines (unless rolling/unspecified and independently verified).
3. Match existing Book1 records before insertion using apply link, source URL where available, and normalized title + organization. Book1 schema must not change.
4. Fill only the existing opportunity data columns A–N as appropriate. Leave publishing-managed columns O–V blank for the existing publisher.
5. Never update GitHub or `opportunities-feed.json` from the importer. This is a strict one-way integration.
6. Use a script lock, bounded retries, and logs. Do not mark an item imported until the spreadsheet write succeeds.
7. First run must be dry-run/reconciliation; do not bulk-import all existing feed rows without checking Book1 for duplicates.
8. Do not create a second publisher, duplicate hourly trigger, or parallel discovery automation. Reuse the existing publisher and add only one importer trigger after validation.

## Current status

This integration is being prepared on branch `feat/github-opportunity-feed`. It is not active on the production branch until reviewed and merged. No GitHub Actions workflow is added.
