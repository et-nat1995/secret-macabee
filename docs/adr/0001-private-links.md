# 1. Separate invites, organizer links, and reveal links

An exchange has a shareable invite, an organizer has a private management link, and each participant has their own private reveal link. This avoids collecting email addresses or requiring accounts. Roles are enforced by the API, and the organizer never receives the complete set of matches.

The API stores one-way digests of separate invite, organizer, and participant
secrets. Links deliver the secrets in URL fragments; the browser sends them
explicitly in the Authorization header. Invite holders can request a place;
the organizer must approve it before the draw. The organizer can remove
unwanted entries, but never receives a participant’s private secret.

The links are bearer credentials. Anyone who receives a private link also
receives its authority until it expires or is replaced. The current holder
can replace it without changing an existing draw: database updates compare
against the current secret, so only one concurrent replacement can succeed.
There is no recovery once the current link is lost or expired. Service
operators with database access are outside this application-level privacy
boundary.
