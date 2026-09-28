# dev-auth

**Placeholder — this is a v2 artifact and does nothing yet.**

In v2, this becomes a local token issuer that mints correctly-shaped tokens at each role, so WikiDocs can be built and tested before the real auth service exists. It is **never deployed** — production trusts exactly one configured issuer and refuses to boot otherwise.

v1 is single-user with no authentication, so nothing here is needed until then. See [`DESIGN.md` §6](../../DESIGN.md#6-architecture).
