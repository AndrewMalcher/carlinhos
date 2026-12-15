<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project Instructions

### Token Efficiency

- Read only relevant files and documentation sections.
- Use targeted searches instead of reading entire files.
- Avoid redundant file reads and repeated analysis.
- Prefer minimal, incremental changes.
- Reuse existing components, utilities and dependencies.
- Avoid unnecessary refactoring.
- Limit terminal output to relevant information.
- Never reproduce existing source code in chat unnecessarily.
- Avoid lengthy explanations and execution plans.
- Keep final responses under 100 words unless requested.
- Respond in Brazilian Portuguese.

### Development

- Implement requested changes directly.
- Preserve existing functionality.
- Follow existing architecture and coding conventions.
- Do not upgrade dependencies without explicit authorization.
- Avoid introducing unnecessary dependencies.
- Run tests proportional to the changes.
- Report actual errors and unresolved issues.
- Never claim unperformed validations.

### 3D Development

- Preserve existing scene structure whenever possible.
- Reuse geometries, materials and textures.
- Avoid unnecessary draw calls.
- Avoid object allocation inside render loops.
- Dispose unused GPU resources.
- Prioritize visual quality and rendering performance.
- Preserve desktop and mobile compatibility.
- Validate visual changes when browser tools are available.
- Avoid rewriting unrelated 3D components.

### Project Protection

- Preserve authentication and authorization.
- Preserve database structure unless explicitly requested.
- Preserve scheduling and business rules.
- Do not modify unrelated files.
- Never expose credentials or environment secrets.
