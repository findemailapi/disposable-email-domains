# Disposable email domains

Use [domains.txt](domains.txt) or [domains.json](domains.json) to flag temporary addresses without sending personal data to a server. Both files contain the same 107 lowercase domains, sorted and deduplicated.

## Check an address offline

Run from the repository root with Python 3.

```python
from pathlib import Path

domains = set(Path("domains.txt").read_text().splitlines())

def matches(address):
    local, separator, host = address.strip().rpartition("@")
    if not local or not separator or not host:
        raise ValueError("Expected an email address")
    return host.lower().rstrip(".") in domains

print(matches("someone@example.org"))  # False
```

This is an exact domain match. An unlisted address may still be temporary. Review matches before restricting signups. Domains can change ownership.

## Refresh the snapshot

Compare the local files with the [live domain list](https://findemailapi.com/disposable-email-domains/) before deploying an update.

```sh
curl -fsS 'https://findemailapi.com/v1/tools/disposable/domains?format=txt' -o latest.txt
diff -u domains.txt latest.txt
```

Report a false positive to [support@findemailapi.com](mailto:support@findemailapi.com) with the domain only.

[FindEmailAPI](https://findemailapi.com) · [MIT license](LICENSE)

## Weekly DNS review

Run `node scripts/check-mx.mjs` with Node.js 22 to compare the TXT and JSON files and check MX records. The weekly workflow lists missing, null and inconclusive results in the run summary. A missing MX record can still allow delivery via address records. A DNS timeout can be temporary. Review flagged domains before editing either file. The workflow never changes the list.
