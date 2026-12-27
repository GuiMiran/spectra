# Data model

Registry: schemaVersion exactly 1; visibility PUBLIC or PRIVATE; profiles array of 0–1024 Profile objects.
Profile: id stable lower-case slug; repository owner/name, revision and blob 40 lowercase hex; path relative safe slash-separated file path; capabilities nonempty unique lower-case tokens; state DECLARED; evaluation NOT_EVALUATED; runtime NOT_VERIFIED. No fields for executable commands, credentials, permissions, model configuration or automatic promotion. Identity and repository/path unique; public and private sources may not collide. Combined view includes counts and candidates, no authority. Version/compatibility not inferred.

Review clarification: repository name allows letters, digits, dot, underscore,
and hyphen, including initial punctuation; reject the segments `.` and `..`.
Capability arrays are dense; the 1024-profile maximum applies to both an
individual registry and the combined view. CLI overlay input is a regular
file, at most 1 MiB, and must validate as PRIVATE JSON.

Review clarification: the overlay open itself must refuse a symbolic link,
including a link substituted after an earlier path check. Platforms that
cannot open without following links reject the overlay. Overlay success-path
tests follow that same availability rule.
