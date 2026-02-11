# Framework Analysis Synthesis: Vietnamese Multi-Agent Orchestration

**Date:** 2026-02-09
**Phase:** 01 - Research Existing Framework
**Status:** Complete

## Executive Summary

ClaudeKit Engineer v2.10.1 provides robust infrastructure for implementing Vietnamese Multi-Agent Orchestration System. Three parallel researchers analyzed token tracking, quality evaluation, and agent orchestration - revealing strong foundation with specific gaps requiring new implementation.

## Reusable Components Mapping

### Token Tracking → Accountant Role

**Existing Infrastructure:**
- OAuth API integration (`usage-context-awareness.cjs`)
- 60s cache with cross-platform credential access
- Current visibility: statusline UI + context injection

**Reusable:**
- API fetch mechanism
- Cache architecture (`/tmp/ck-usage-limits-cache.json`)
- Throttling logic (1min prompts, 5min tools)

**Gaps Requiring Implementation:**
- Per-agent token tracking (no current agent-level visibility)
- Task delta calculation (only aggregate tracking exists)
- Accounting cache extension
- Efficiency Index calculation integration

**Extension Points:**
- New hook: `token-accountant.cjs` (PostToolUse trigger)
- Cache enhancement: Add `accounting` field to cache structure
- Context injection: Agent-specific usage visibility

### Quality Evaluation → QC Role

**Existing Infrastructure:**
- `code-reviewer` agent with edge case scouting
- 4-tier priority system (Critical/High/Medium/Low)
- Binary quality gates (tests/build/security)

**Reusable:**
- Quality dimensions framework (code/type/build/perf/security/completion)
- Workflow integration points (post-testing, pre-merge)
- Verification protocol (NO COMPLETION WITHOUT EVIDENCE)

**Gaps Requiring Implementation:**
- Numerical scoring (1-10 scale) - current system is qualitative only
- QC coordinator agent (no dedicated quality orchestration)
- Quality ≥ 5 threshold enforcement
- Quality metrics collection skill

**Extension Points:**
- New agent: `qc-coordinator.md`
- Skill: `quality-metrics/SKILL.md`
- Workflow integration: 4 checkpoint locations (post-impl, post-test, post-review, pre-merge)

### Agent Orchestration → Director Role

**Existing Infrastructure:**
- Task tool delegation (sequential/parallel patterns)
- Context injection via `subagent-init.cjs` (~200 tokens)
- Session state management
- 9 specialized agents (researcher, planner, tester, etc.)

**Reusable:**
- Hook system architecture (SessionInit, SubagentInit)
- Plan resolution hierarchy (session > branch > default)
- Agent config system (`.claude/config.json`)
- File ownership boundaries for parallel execution

**Gaps Requiring Implementation:**
- Director agent configuration (no orchestration coordinator)
- Complexity Factor declaration protocol
- Penalty framework briefing system
- Pre-delegation briefing enforcement

**Extension Points:**
- Context injection: `subagent-init.cjs` lines 165-171
- Agent config: Add director to `config.json.subagent.agents`
- Workflow integration: Cook skill Step 0.5 (Director Briefing)
- Protocol documentation: `orchestration-protocol.md` extension

## Architecture Integration Map

```mermaid
graph TD
    A[Director Agent] -->|Declares CF + Penalties| B[Briefing Protocol]
    B -->|Locked Metadata| C[Task Execution]

    C -->|Token Tracking| D[Token Accountant Hook]
    D -->|Per-Agent Delta| E[Accounting Cache]

    C -->|Quality Scoring| F[QC Coordinator]
    F -->|1-10 Scale| G[Quality Metrics]

    E -->|Token Data| H[Accountant Report]
    G -->|Quality Score| H

    H -->|E = Q×10 - T/(CF×100)| I[Efficiency Calculation]
    I -->|E Score| J[Reward/Penalty Enforcement]

    J -->|Model/Context Changes| A
```

## Code File Integration Matrix

| Vietnamese Role | Existing File | New File Required | Modification Type |
|----------------|---------------|-------------------|-------------------|
| **Director** | N/A | `.claude/agents/director.md` | Create agent config |
| | `.claude/hooks/subagent-init.cjs` | N/A | Extend context injection |
| | `.claude/rules/orchestration-protocol.md` | N/A | Add briefing pattern |
| **QC** | `.claude/agents/code-reviewer.md` | `.claude/agents/qc-coordinator.md` | Create coordinator |
| | `.claude/rules/primary-workflow.md` | `.claude/skills/quality-metrics/SKILL.md` | Add metrics skill |
| | N/A | `.claude/hooks/qc-checkpoint.cjs` | Create checkpoint hook |
| **Accountant** | `.claude/hooks/usage-context-awareness.cjs` | `.claude/hooks/token-accountant.cjs` | Create accounting hook |
| | N/A | `.claude/hooks/lib/accounting-utils.cjs` | Create utils library |
| | N/A | `.claude/hooks/efficiency-calculator.cjs` | Create E formula engine |

## Workflow Integration Points

### Pre-Delegation (Director Briefing)
**Hook:** New `director-briefing.cjs`
**Trigger:** Before Task tool delegation
**Responsibility:**
1. Analyze task complexity keywords
2. Calculate CF (1.0-10.0 scale)
3. Generate briefing from template
4. Lock as immutable metadata
5. Publish to all agents

### During Execution (Token Tracking)
**Hook:** New `token-accountant.cjs`
**Trigger:** PostToolUse events
**Responsibility:**
1. Capture per-agent token consumption
2. Calculate delta from baseline
3. Update accounting cache
4. Inject into agent context

### Post-Completion (Quality Scoring)
**Agent:** New `qc-coordinator.md`
**Trigger:** After task completion
**Responsibility:**
1. Evaluate quality (1-10 scale)
2. Enforce Quality ≥ 5 threshold
3. Document quality dimensions
4. Pass to Accountant

### Post-Judgment (Efficiency Calculation)
**Hook:** New `efficiency-calculator.cjs`
**Trigger:** After QC scoring
**Responsibility:**
1. Retrieve CF from briefing metadata
2. Get token delta from accounting cache
3. Calculate E = (Q × 10) - (T / (CF × 100))
4. Categorize: Excellent/Good/Poor/Critical

### Post-Calculation (Reward/Penalty)
**Hook:** New `enforcement-engine.cjs`
**Trigger:** After E calculation
**Responsibility:**
1. Read judgment category
2. Execute resource modifications
3. Log changes for audit
4. Update agent configurations

## Implementation Gaps Summary

### Critical Gaps (Must Implement)
1. **Numerical Quality Scoring**: Current system is qualitative only
2. **Per-Agent Token Tracking**: No agent-level visibility exists
3. **Efficiency Index Formula**: No calculation engine
4. **CF Declaration Protocol**: No transparency mechanism
5. **Reward/Penalty Enforcement**: No economic incentive layer

### Nice-to-Have (Optional Enhancements)
1. Quality trend analysis dashboard
2. Historical accounting data aggregation
3. Multi-user accounting isolation
4. Performance metrics integration

## Token Efficiency Analysis

**Current Context Injection:** ~200 tokens per subagent
**Vietnamese Extensions:**
- Director briefing: ~50 tokens (CF + penalties)
- Accounting data: ~30 tokens (token usage visibility)
- QC criteria: ~40 tokens (quality dimensions)

**Total per subagent:** ~320 tokens (60% increase - acceptable)

## Risk Assessment

### Low Risk (Reuse Existing)
- Hook architecture (proven, stable)
- Agent orchestration (14 agents operational)
- Token API integration (OAuth working)

### Medium Risk (Extend Existing)
- Cache structure modifications (backward compatibility needed)
- Workflow integration (must not break current patterns)
- Context injection expansion (token budget management)

### High Risk (New Implementation)
- Efficiency Index accuracy (formula correctness critical)
- Quality scoring consistency (subjective → objective transition)
- Enforcement reversibility (must preserve agent recovery)

## Next Steps → Phase 02

Armed with this analysis, Phase 02 will design:

1. **Director Agent Architecture**
   - CF calculation algorithm
   - Briefing template structure
   - Metadata locking mechanism

2. **QC Coordinator Architecture**
   - 1-10 scoring rubric
   - Quality dimension mapping
   - Checkpoint integration points

3. **Accountant Architecture**
   - Token delta tracking logic
   - E formula implementation
   - Reward/penalty classification

4. **Governance Coordination**
   - Pre-delegation protocol
   - Post-judgment workflow
   - Transparency enforcement

## Unresolved Questions for Phase 02

1. **Token Attribution**: How to accurately assign tokens to agents in parallel execution?
2. **Quality Subjectivity**: How to ensure consistent 1-10 scoring across different tasks?
3. **CF Calculation**: Which keywords map to which CF ranges?
4. **Enforcement Reversibility**: How to undo penalties when agent improves?
5. **Budget Controls**: When should Accountant block further agent spawns?

## References

- **R1 Report:** `/Users/february10/Documents/agents/plans/260209-1849-vietnamese-multi-agent-orchestration/research/r1-token-tracking-analysis.md`
- **R2 Report:** `/Users/february10/Documents/agents/plans/260209-1849-vietnamese-multi-agent-orchestration/research/r2-quality-evaluation-analysis.md`
- **R3 Report:** `/Users/february10/Documents/agents/plans/260209-1849-vietnamese-multi-agent-orchestration/research/r3-orchestration-analysis.md`

---

**Research Phase Status:** ✅ Complete (3 reports, 1 synthesis)
**Total Token Investment:** ~850 tokens (R1) + ~226 tokens (R2) + ~292 tokens (R3) = ~1368 tokens
**Efficiency:** Parallel execution saved ~2-3 hours vs sequential approach
