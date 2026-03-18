# CONTRACT.md - Internal Skills Discovery and Execution

## Introduction
This contract outlines how internal skills are discovered and utilized by the external executive layer (Claude Code).

## Internal Skills Discovery
- Internal skills must be indexed in `skills-index.json` for fast routing.
- Skills must be stored in the `/skills/` directory.

## External Executive Layer Interaction
- Skills are executed via `skill.json` files.
- Each skill must include mapping to MONEY, LEVERAGE, or CONTROL for effective alignment.

## `skill.json` Fields
- `name`: Skill name
- `description`: Brief overview
- `category`: Skill family
- `mapping`: Direct alignment (MONEY, LEVERAGE, CONTROL)
- `execution_steps`, `metrics`

## Permissions and Approvals
- Compliance with the "Agentic Control Rule"
- All actions logged and open for audit

## Integration
Skills can be called externally once they meet compliance and are formally approved.