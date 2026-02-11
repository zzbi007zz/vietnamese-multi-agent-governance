# Phase 02: Design Governance Architecture

## Context Links

- Phase 01 research: `./research/synthesis-framework-analysis.md`
- Existing agents: `.claude/agents/*.md`
- Requirements: `../../idea.md`

## Overview

**Priority**: P1
**Status**: Pending
**Effort**: 2h

Design Director/QC/Accountant coordination layer that extends existing orchestration without breaking current workflows.

## Key Insights

**Design Principles** (from Phase 01):
- Extend existing agent system, don't replace
- Reuse token tracking and quality evaluation
- Add governance layer via hooks and new agents
- Maintain backward compatibility

**Core Challenge**: Vietnamese system requires transparent briefing BEFORE task execution, but current orchestration doesn't expose pre-task coordination.

## Requirements

### Functional Requirements

1. **FR-01**: Director Agent Configuration
   - Declares Complexity Factor (CF: 1.0-10.0)
   - Publishes penalty framework
   - Approves final outputs
   - No mid-task rule changes

2. **FR-02**: QC Agent Configuration
   - Scores outputs (1-10 scale)
   - Enforces Quality ≥ 5 threshold
   - Triggers rework if needed
   - Reports to Director

3. **FR-03**: Accountant Agent Configuration
   - Tracks token usage
   - Calculates Efficiency Index
   - Generates audit reports
   - Recommends penalties/rewards

4. **FR-04**: Workflow Coordination
   - Step 1: Public Briefing (Director → CF + penalties)
   - Step 2: Execution (Worker agents)
   - Step 3: Quality Check (QC scores)
   - Step 4: Accounting (Calculate E)
   - Step 5: Judgment (Director enforces)

### Non-Functional Requirements

- **NFR-01**: Zero breaking changes to existing agents
- **NFR-02**: All coordination via existing Task tool
- **NFR-03**: Audit trail in plans/reports/

## Architecture

### System Design

```
┌─────────────────────────────────────────────────────────┐
│                    User Request                         │
└────────────────────────┬────────────────────────────────┘
                         │
                    ┌────▼─────┐
                    │ Director │ (New)
                    │  Agent   │
                    └────┬─────┘
                         │
        ┌────────────────┼────────────────┐
        │ Public Briefing (CF + Penalties)│
        └────────────────┬────────────────┘
                         │
            ┌────────────▼────────────┐
            │  Existing Agent System  │
            │  (planner, developer,   │
            │   tester, etc.)         │
            └────────────┬────────────┘
                         │
                    ┌────▼─────┐
                    │    QC    │ (New)
                    │  Agent   │
                    └────┬─────┘
                         │
                  ┌──────▼──────┐
                  │ Quality ≥ 5?│
                  └──┬───────┬──┘
                     │       │
                   Yes       No → Rework
                     │
                ┌────▼──────┐
                │Accountant │ (New)
                │  Agent    │
                └────┬──────┘
                     │
           ┌─────────▼─────────┐
           │ Calculate E Score │
           │ E = (Q×10) - ...  │
           └─────────┬─────────┘
                     │
                ┌────▼─────┐
                │ Director │
                │ Judgment │
                └──────────┘
```

### Component Interactions

**Director Agent**:
- Input: User request
- Output: Task assignment + CF + penalty framework
- Delegates to: Existing agents (planner, developer, etc.)
- Receives from: QC (quality score), Accountant (E score)

**QC Agent**:
- Input: Worker agent output
- Output: Quality score (1-10)
- Delegates to: Worker agent (if rework needed)
- Receives from: Worker agents

**Accountant Agent**:
- Input: Token usage (from usage-context-awareness.cjs), Quality score (from QC)
- Output: Efficiency Index (E), audit report
- Delegates to: None
- Receives from: QC

### Data Flow

```
┌────────────┐
│   Task     │
│ Metadata   │ ← Director stores CF, penalties
└─────┬──────┘
      │
┌─────▼──────┐
│   Token    │
│   Cache    │ ← usage-context-awareness.cjs
└─────┬──────┘
      │
┌─────▼──────┐
│  Quality   │
│   Score    │ ← QC agent output
└─────┬──────┘
      │
┌─────▼──────┐
│ Efficiency │
│   Index    │ ← Accountant calculation
└────────────┘
```

## Related Code Files

**To Create**:
- `.claude/agents/director.md` (agent config)
- `.claude/agents/qc.md` (agent config)
- `.claude/agents/accountant.md` (agent config)
- `.claude/hooks/director-briefing.cjs` (pre-task hook)
- `.claude/hooks/efficiency-tracker.cjs` (post-task hook)

**To Modify**:
- None (zero breaking changes)

## Implementation Steps

### 1. Design Director Agent Configuration

**Specification**:
```yaml
---
name: director
description: Coordinates multi-agent workflows with transparent governance. Declares Complexity Factor and penalty framework before task execution.
model: opus
---

## Responsibilities
- Analyze user request complexity
- Declare CF (1.0-10.0) publicly
- Publish penalty framework (E thresholds)
- Delegate to existing agents
- Review QC/Accountant reports
- Enforce rewards/penalties

## Workflow
Step 1: Receive user request
Step 2: Calculate CF based on complexity
Step 3: Publish briefing (CF + penalties)
Step 4: Delegate to worker agents
Step 5: Review QC quality score
Step 6: Review Accountant E score
Step 7: Enforce judgment
```

### 2. Design QC Agent Configuration

**Specification**:
```yaml
---
name: qc
description: Quality control agent that scores outputs on 1-10 scale. Enforces minimum quality threshold (≥5) and triggers rework if needed.
model: sonnet
---

## Responsibilities
- Receive worker agent output
- Score quality (1-10) across dimensions
- Check Quality ≥ 5 threshold
- Trigger rework if Quality < 5
- Report score to Director

## Quality Dimensions
- Correctness: Meets requirements
- Completeness: No missing features
- Code quality: Readable, maintainable
- Performance: Acceptable speed
- Security: No vulnerabilities
```

### 3. Design Accountant Agent Configuration

**Specification**:
```yaml
---
name: accountant
description: Tracks token usage and calculates Efficiency Index. Generates audit reports for Director judgment.
model: haiku
---

## Responsibilities
- Fetch token usage from cache
- Receive quality score from QC
- Calculate E = (Quality × 10) - (Token / (CF × 100))
- Generate audit report
- Recommend penalties/rewards

## Efficiency Index Thresholds
- E ≥ 80: Excellent (reward)
- E 50-79: Good (no action)
- E 20-49: Poor (warning)
- E < 20: Critical (penalty)
```

### 4. Design Hook Integration

**director-briefing.cjs** (PreTaskDelegation hook):
- Triggers when Director delegates task
- Stores CF and penalty framework in temp file
- Makes data available to Accountant

**efficiency-tracker.cjs** (PostTaskCompletion hook):
- Triggers after worker agent completes
- Fetches token usage from cache
- Passes to QC → Accountant → Director pipeline

### 5. Design Audit Report Format

**Template**: `plans/reports/governance-audit-{timestamp}.md`

```markdown
# Governance Audit Report

## Task Metadata
- Task: {description}
- Agent: {worker_agent}
- CF: {complexity_factor}
- Declared Penalties: {penalty_framework}

## Execution Metrics
- Token Usage: {tokens}
- Quality Score: {1-10}
- Efficiency Index: {calculated_E}

## Judgment
- Result: {Reward | No Action | Warning | Penalty}
- Action Taken: {description}

## Accountability Table
| Agent | CF | Quality | Token | E Score | Result |
|-------|-----|---------|-------|---------|--------|
| {name} | {CF} | {score} | {tokens} | {E} | {action} |
```

## Todo List

- [ ] Draft director.md agent config
- [ ] Draft qc.md agent config
- [ ] Draft accountant.md agent config
- [ ] Design director-briefing.cjs hook
- [ ] Design efficiency-tracker.cjs hook
- [ ] Design audit report template
- [ ] Document workflow integration points
- [ ] Validate against YAGNI/KISS/DRY

## Success Criteria

**Definition of Done**:
1. 3 agent configs designed (Director, QC, Accountant)
2. 2 hooks designed (briefing, tracker)
3. Audit report template created
4. Workflow diagram validated
5. Zero breaking changes confirmed
6. Ready for implementation (Phase 03)

**Validation Methods**:
- Trace sample task through workflow
- Verify all 5 steps execute correctly
- Confirm existing agents unaffected

## Risk Assessment

**Potential Issues**:
- Over-complex coordination → Mitigation: Use lightest possible hooks
- CF calculation subjective → Mitigation: Document CF guidelines
- Token tracking inaccurate → Mitigation: Validate against API in Phase 07

**Mitigation Strategies**:
- Keep hooks minimal (< 100 lines each)
- Provide CF examples (1.0 = simple bug fix, 10.0 = new feature)
- Cross-check token data with Claude API

## Security Considerations

- Penalty enforcement could be abused → Only Director can modify resources
- Token data exposure → Respect privacy-block.cjs patterns

## Next Steps

1. Complete all design artifacts
2. Review with YAGNI/KISS/DRY lens
3. Proceed to Phase 03: Token metrics integration
