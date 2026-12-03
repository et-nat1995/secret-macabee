# 1. Separate invites, organizer links, and reveal links

An exchange has a shareable invite, an organizer has a private management link, and each participant has their own private reveal link. This avoids collecting email addresses or requiring accounts. Roles are enforced by the API, and the organizer never receives the complete set of matches.

The API stores one-way digests of the opaque secrets. The links deliver the secrets in URL fragments; the browser sends them explicitly in the Authorization header. Do not share a private link: anyone who receives it also receives its authority. Lost-link recovery and rotation are not implemented in the first release.
