# AI Working Agreement
- Follow PROJECT_BLUEPRINT.md exactly. Strict TDD: RED commit -> GREEN commit -> REFACTOR commit.
- Layering: routers -> services -> repositories -> models. No business logic in routers, no SQL in services.
- No in-memory DB anywhere (tests use temp file SQLite). All times tz-aware UTC via injected Clock.
- Seat changes use atomic conditional UPDATEs only.
- Every AI-assisted commit message ends with two blank lines then the co-author trailer of the AI tool that actually did the work:
    Co-authored-by: <Tool name> <noreply email>     (e.g. Gemini <noreply@google.com>)
- Commit types: test: (red) · feat:/fix: (green) · refactor: · docs: · chore:
- Never edit files in prompts/. Run `make test` before every GREEN commit.
