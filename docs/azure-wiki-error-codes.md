# Azure DevOps Wiki: Generic Core Error Codes

> **Source:** Valify Azure DevOps wiki, page "Generic Core Error Codes" (author Hazem Nabil, Feb 11), `01-Valify-solutions` wiki, page 6030:
> https://dev.azure.com/Valify-Platform/01-Valify-solutions/_wiki/wikis/01-Valify-solutions.wiki/6030/Generic-Core-Error-Codes
>
> Copied into this repo on 2026-11-29 from text the project owner pasted. The wiki is private and cannot be read from Claude sessions, so check the live page if this copy may be stale.

## Scope (from the wiki)

These are the standard error codes of the Django application (the Valify core platform). At the time the page was written, they apply to all services.

`settings.TECH_SUPPORT_EMAIL` is an environment variable with the default value `techsupport@valify.me`. Confirm with the Core or DevOps teams if needed.

## Generic error codes

| Error name | Valify code | HTTP status | Message | Description (from the wiki) | Notes |
|---|---|---|---|---|---|
| `contact_server_admin` | 5015 | 422 | An error occurred. Please try again and if the error persists, please contact us at settings.TECH_SUPPORT_EMAIL | A general exception has occurred that requires the tech team's input to handle. Consult the Core team to identify the issue. | |
| `unregistered_service` | 5003 | 422 | You are not registered to this service. To register to this service, please contact the server admin. | This service is not available to the provided bundle key. Consult Customer Success. | |
| `invalid_bundle_key` | 5000 | 422 | Incorrect bundle key. Please make sure the bundle key is entered correctly and try again. | The bundle key is not related to the organization of the user linked to the access token. | |
| `disabled_bundle` | 5010 | 422 | Bundle disabled. To re-activate the bundle, please contact us at {settings.TECH_SUPPORT_EMAIL} | The bundle is disabled. The user needs to contact Tech Support for its activation. | |
| `exceeded_trials` | 5002 | 422 | Maximum number of trials per registration session exceeded. Please generate a new access token and try again. | The user needs to generate a new access token. | |
| `invalid_access_token` | N/A | 403 | Invalid access token | The access token does not exist in the system. | English only |
| `contact server admin` | N/A | 400 | Please contact server admin | An unexpected error has occurred. Contact the Core team as soon as possible. | English only |

## How these codes appear in BigQuery (verified 2026-11-29)

Query: `public_transaction`, 2026-08-31 to 2026-11-28, both environments, code taken with `REGEXP_EXTRACT(error_codes, r'(\d{4}) - ')`.

| Code | Production rows | Stage rows |
|---|---|---|
| 5015 | 19,528 | 234 |
| 5000 | 0 | 0 |
| 5002 | 0 | 0 |
| 5003 | 0 | 0 |
| 5010 | 0 | 0 |
| "Invalid access token" or "Please contact server admin" (text match) | 0 | 0 |

- **5015 is the only generic code that reaches the transaction table.** Per the wiki, it means a general exception that needs the tech team. On the Service Performance page it is the clearest "our fault" signal.
- 5000, 5002, 5003, 5010 and the two uncoded errors never appear. A reasonable reading is that these requests are rejected before a transaction row is written, so they are invisible in BigQuery. This is not confirmed with engineering.

## What the wiki does not cover

The wiki page lists generic codes only. The service-specific codes seen in production (4001, 4004, 4201, 4204, 4205, 4301, 5007, 5008, 5009, 5019, 5032 to 5036, 5043, 5044, 5045, 5057, 5071) are not defined on this page. Their meaning and fault owner still need a source (KB Open Question #25).

Notable: 4001 and 5009 carry the same English message as 5015 ("An error occurred. Please try again and if the error persists, please contact us at techsupport@valify.me") but are not on this page. Whether they mean the same thing is unconfirmed.
