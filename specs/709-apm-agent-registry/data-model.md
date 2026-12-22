# Data model

Registry: schemaVersion exactly 1; visibility PUBLIC or PRIVATE; profiles array of 0–1024 Profile objects.
Profile: id stable lower-case slug; repository owner/name, revision and blob 40 lowercase hex; path relative safe slash-separated file path; capabilities nonempty unique lower-case tokens; state DECLARED; evaluation NOT_EVALUATED; runtime NOT_VERIFIED. No fields for executable commands, credentials, permissions, model configuration or automatic promotion. Identity and repository/path unique; public and private sources may not collide. Combined view includes counts and candidates, no authority. Version/compatibility not inferred.
