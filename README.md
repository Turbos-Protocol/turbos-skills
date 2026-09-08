# Turbos CLMM SDK Skill

An Agent Skills-compatible guide for building and upgrading Turbos Finance CLMM integrations on Sui. It supports Codex, Claude, and other hosts that implement the open Agent Skills standard.

The current release targets:

- `turbos-clmm-sdk` 4.0.1+
- `@mysten/sui` 2.20.0+
- Node.js 22+
- ESM and the Sui gRPC/Core API

## Install

ClawHub:

```bash
npx clawhub install turbos
```

Codex repository scope:

```text
.agents/skills/turbos-skills/
```

Claude Code repository scope:

```text
.claude/skills/turbos-skills/
```

Copy this directory to the relevant location, or symlink it where the host supports symlinked skills.

## Contents

`SKILL.md` contains the decision workflow and safety constraints. Detailed SDK guidance is split across `references/` so agents load only the material needed for a request. Run the repository validator after changes:

```bash
npm test
```

## Links

- [Turbos CLMM SDK](https://github.com/turbos-finance/turbos-clmm-sdk)
- [Agent Skills specification](https://agentskills.io/specification)
- [Codex skills documentation](https://developers.openai.com/codex/skills)
- [Claude Agent Skills documentation](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview)
