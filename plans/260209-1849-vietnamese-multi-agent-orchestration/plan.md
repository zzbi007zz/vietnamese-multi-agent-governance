---
title: "Vietnamese Multi-Agent Orchestration System"
description: "Implement Director/QC/Accountant governance with transparency, efficiency scoring, and reward/penalty economics"
status: pending
priority: P1
effort: 12h
branch: main
tags: [multi-agent, governance, economics, token-tracking, quality-control]
created: 2026-02-09
---

# Vietnamese Multi-Agent Orchestration System

## Overview

Implementation plan for transparent AI governance model with Director, QC, and Accountant roles. System adds economic incentives layer on top of existing ClaudeKit Engineer v2.10.1 framework.

**Core Innovation**: Efficiency Index (`E = (Quality × 10) - (Token / (CF × 100))`) drives resource allocation and agent performance optimization.

## Phases

| Phase | Description | Effort | Status |
|-------|-------------|--------|--------|
| [01](phase-01-research-existing-framework.md) | Research existing orchestration and metrics | 2h | Pending |
| [02](phase-02-design-governance-architecture.md) | Design Director/QC/Accountant coordination layer | 2h | Pending |
| [03](phase-03-implement-token-metrics-integration.md) | Integrate token tracking with quality scoring | 2h | Pending |
| [04](phase-04-implement-efficiency-calculation.md) | Build Efficiency Index calculation engine | 1.5h | Pending |
| [05](phase-05-implement-briefing-protocol.md) | Create transparent briefing and CF declaration | 1.5h | Pending |
| [06](phase-06-implement-reward-penalty-system.md) | Build reward/penalty enforcement system | 2h | Pending |
| [07](phase-07-integration-testing.md) | End-to-end workflow testing | 1h | Pending |

## Key Constraints

**YAGNI/KISS/DRY Principles**:
- Reuse existing agent system (14 agents), hooks (52 files), token tracking
- Extend, don't rebuild orchestration protocol
- Minimal new infrastructure

**Transparency Requirements**:
- CF and penalty framework declared before task start
- No mid-task rule changes
- All metrics visible to all agents

**Quality First**:
- Quality < 5 → E = 0 (automatic failure)
- Rework adds token cost but improves quality

## Success Criteria

1. Director publicly declares CF (1.0-10.0) and penalties pre-task
2. QC scores outputs (1-10 scale), enforces Quality ≥ 5 threshold
3. Accountant calculates E score using formula
4. Reward/penalty enforcement modifies agent resources
5. Full audit trail in reports folder

## Dependencies

- Existing: usage-context-awareness.cjs (token tracking)
- Existing: Agent orchestration (Task tool, subagent-init.cjs)
- Existing: Quality evaluation framework
- New: Director/QC/Accountant agent configurations
- New: Efficiency Index calculation module
- New: Reward/penalty enforcement hooks

## Risk Assessment

**High Risk**: Over-engineering governance → Use lightest possible layer
**Medium Risk**: Token tracking accuracy → Verify against Claude API limits
**Low Risk**: Agent coordination → Existing orchestration patterns proven

## Next Steps

1. Execute Phase 01: Deep-dive research on existing framework
2. Spawn parallel researchers for token tracking, quality evaluation, agent coordination
3. Synthesize findings into architecture design (Phase 02)
