# Vendored: youtube-agent skill pack

- Source: https://github.com/Jakeschincariol/youtube-agent-skill @ a2feb2104981a375ffd4f87ee04f4f5344ac43c6 (2026-09-16)
- Licence: MIT (copy in each `yt-*/LICENSE-youtube-agent`).
- Skills: yt-script, yt-package, yt-edit, yt-comment, yt-plan, yt-viral, yt-retention, yt-shorts,
  yt-seo, yt-chapters, yt-audit. Python tools are stdlib-only, no network.
- Review (2026-12-05): no upload/publish code, no network calls, no credentials. Every skill ends
  with "ship it, or change it?" — consistent with the channel rule that nothing posts without
  ichi's per-video approval.

## Local changes
- Voice path: skills read `.claude/youtube/voice.md` in this repo first (cloud containers lose `~`),
  then fall back to `~/.claude/youtube/voice.md`.
- Added `.claude/youtube/voice.md` for @SnapTheoryClips.
