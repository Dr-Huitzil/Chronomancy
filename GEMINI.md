# Project Rules: Chronomancy

## 1. Git Hygiene & Dependency Management
- **Always Maintain `.gitignore`**: Ensure `node_modules/`, `dist/`, `build/`, and local logs are strictly ignored.
- **Never Stage or Commit Dependencies/Build Artifacts**:
  - Never run `git add .` blindly.
  - Always verify `git status` before committing.
  - If dependencies or build outputs are ever detected in git, immediately untrack them via `git rm -r --cached`.
- **Remote Push Caution**: Only push to remote (`origin`) when explicitly asked by the user.

## 2. Security & Secret Hygiene
- **Zero Secrets / API Keys in Git**:
  - Strictly ignore `.env`, `.env.*`, `*.pem`, `*.key`, credentials files, and private tokens.
  - Only check in `.env.example` templates containing sanitized placeholder values.
  - Never hardcode API keys, auth tokens, or private endpoints in source files.

## 3. Architecture & Design Principles
- **OLED Void Palette**: Base canvas `#000000` with subtle moss `#2ee6a8` and amber `#f59e0b` accents.
- **Zero AI-Slop**: No purple goo gradients, no decorative pulsing live dots, no nested card bloat, no generic filler icons.
- **Emoji Rule**: Strictly zero emojis across UI, copy, buttons, and badges, with the single explicit exception of astronomical moon phase glyphs (`🌑`-`🌘`).
- **Deterministic & Local-First**: Mathematical time accounting (1,440-minute daily budget), zero unneeded cloud calls, local client horology.
