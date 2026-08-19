# Glossary

Fixed vocabulary for WikiDocs. These terms are used **verbatim** in prose, interface copy, and code identifiers across [`SPEC.md`](SPEC.md), the UX spines, and the architecture spine. Do not introduce synonyms.

- **Article** — A single wiki page at a stable address; the atomic unit of documentation. Carries exactly one Permission Level, zero or more Tags, an ordered set of Sections, and an ordered list of Revisions.
- **Section** — A heading-delimited division within an Article, and a first-class row rather than a span of text. Carries its own Permission Level, always at or above its Article's. Redaction lives here.
- **Revision** — An immutable snapshot of an Article's full ordered Section set at one save, with author and timestamp. Articles have one or more.
- **Permission Level** — An ordered classification of content sensitivity. Exactly three exist, ranked: `secret` > `trusted` > `everyone`. Every Article and every Section has exactly one.
- **Role** — What a Member may do to content: `Edit` > `Comment` > `View` > `None`. Ranked, and always evaluated relative to a Permission Level.
- **Grant** — The mapping of one Permission Level to one Role for one Member. Every Member holds exactly one Grant per Permission Level, so every Member has exactly three.
- **Tag** — A named label attached to an Article, used for both filtering and hierarchical browsing. Created freely by Editors or chosen from existing Tags. A **top-level system Tag** additionally designates one Article as its overview, which is what makes the Landing Page assemblable.
- **Flag** — A reader-raised marker on a specific Section, with an attached comment, queued for Editor review. Does not propose replacement text.
- **Suggested Change** — A concrete proposed edit to an Article submitted by a Member holding the `Comment` Role, requiring approval by a Member holding `Edit` before it becomes a Revision.
- **Reviewer** — A Member assigned to decide on a specific Suggested Change.
- **Redaction** — A Section withheld from Members below its Permission Level, while the containing Article remains visible.
- **Member** — An authenticated person in the organization, identified by the external auth service. Within WikiDocs a Member is a projection of that external identity, not an owned account.
- **Editor** — Shorthand for a Member holding the `Edit` Role at a given Article's Permission Level. Not a separate status; always relative to specific content.
- **Admin** — A Member who may modify other Members' Grants. **Not a WikiDocs concept** — Admins exist in the auth service, which owns Grant assignment. Retained here because the integration contract and retired requirements refer to the term.
- **Super Admin** — The single hardcoded account in the auth service that may appoint and remove Admins. Likewise external to WikiDocs.
- **Landing Page** — The authenticated entry surface, curated per the Member's team affiliation. A system surface, not an Article: not editable, no Edit affordance, no Revisions.
- **Table of Contents** — The navigable outline of an Article, derived from the headings of the Sections the reader actually receives.

## Terms deliberately not used

- *Permission* on its own — always **Permission Level** or **Grant**, which are different things.
- *Admin* / *Super Admin* as WikiDocs actors — they exist only in the auth service.
- *Page* — the unit is an **Article**; *page* is reserved for browser surfaces such as the Landing Page.
