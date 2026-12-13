# Brief — Add link expiry to snipshort

Source: https://github.com/nirkaufman/sf-demo-snipshort/issues/1, #1

## The problem

Every short link snipshort creates works forever. Anyone creating a link has no way to make it stop working after a set time.

## What the issue makes explicit

- Expiry is optional and is set when the short link is created.
- Expiry is given as a TTL measured in days.
- Visiting an expired short link returns HTTP 410 Gone instead of redirecting.
- Links created without an expiry keep today's behavior and never expire. (Implied by "optional" and "some links".)
- The issue itself says that how expiry is stored, and what happens to an expired link's data, are open decisions.

## What the issue leaves undecided

- **Storage of expiry:** whether to store the TTL in days with the creation time, or an absolute expiry timestamp. The ticket names this as open.
- **What happens to an expired link's data:** keep it forever, purge it lazily or on a schedule, or soft-delete it. The ticket names this too. Each choice changes whether 410 can still be served: once a link is purged, it can't be told apart from a code that never existed (404).
- **The boundary moment:** "after it expires" doesn't say whether a link exactly at its expiry instant counts as expired. It also doesn't say what "days" means: 24-hour periods from creation, or calendar days in some timezone.
- **Valid TTL values:** nothing says whether 0, negative, fractional or very large values are allowed, whether there is a maximum, or what error an invalid value gets.
- **Short-code reuse:** nothing says whether an expired link's short code (or a custom alias, if snipshort has them) can be claimed again for a new link.
- **Changing expiry later:** nothing says whether a link's expiry can be added, extended or removed after creation, or whether it is fixed at creation.
- **Visibility to the creator:** nothing says whether the create response or any link listing shows when a link will expire.
- **410 response body:** the status code is specified, but not what the expired page or response body contains.
