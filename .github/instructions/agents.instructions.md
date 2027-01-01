---
description: 'Guidelines for creating focused custom agents for this repository'
applyTo: '**/*.agent.md'
---

# Custom Agent Guidelines

Adapted from [awesome-copilot's custom-agent guidance](https://github.com/github/awesome-copilot/blob/main/instructions/agents.instructions.md). See `.github/awesome-copilot/README.md` for attribution and license.

- Keep repository-level agent definitions in `.github/agents/` and use lowercase, hyphenated filenames ending in `.agent.md`.
- Give each agent a specific mission, clear boundaries, and a concise, actionable description in YAML frontmatter. Include only the tools it needs; follow least privilege.
- Describe the expected inputs, outputs, and completion conditions. Require the agent to follow the repository instructions and existing implementation patterns.
- Use handoffs only for real, sequential workflows; name an existing target agent and provide the minimum context needed.
- Delegate only work that needs substantial, independent context. Do not split one continuous investigation into artificial sub-tasks.
- Have agents report changes made, checks run, and blockers plainly. Never instruct an agent to expose secrets, bypass authorization, or claim checks it did not run.
