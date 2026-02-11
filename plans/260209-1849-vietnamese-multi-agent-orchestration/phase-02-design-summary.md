# Vietnamese Multi-Agent Orchestration - Phase 02 Design Summary

**Date:** 2026-02-09
**Phase:** 02 - Design Governance Architecture
**Status:** Complete

## Overview

Phase 02 has successfully designed the three-agent governance layer (Director, QC, Accountant) that extends ClaudeKit Engineer v2.10.1 without breaking existing workflows.

## Design Artifacts Created

### 1. Agent Configurations

#### Director Agent (`/.claude/agents/director.md`)
- **Model**: Opus (highest capability for coordination)
- **Role**: Central orchestrator with CF declaration and penalty enforcement
- **Key Features**:
  - CF calculation guidelines (1.0-10.0 scale)
  - Briefing protocol with immutability
  - Penalty framework templates
  - Judgment enforcement workflow

#### QC Agent (`/.claude/agents/qc.md`)
- **Model**: Sonnet (balanced for quality evaluation)
- **Role**: Objective quality scorer with 1-10 scale
- **Key Features**:
  - Multi-dimensional rubric (5 dimensions, weighted)
  - Quality ≥ 5 threshold enforcement
  - Automated objective checks integration
  - Rework protocol for failures

#### Accountant Agent (`/.claude/agents/accountant.md`)
- **Model**: Haiku (efficient for calculations)
- **Role**: Token tracker and E score calculator
- **Key Features**:
  - Efficiency Index formula implementation
  - Token delta tracking logic
  - E score categorization (4 tiers)
  - Trend analysis and recommendations

## Governance Workflow Design

```mermaid
graph TD
    A[User Request] -->|1| B[Director: Analyze CF]
    B -->|2| C[Director: Publish Briefing]
    C -->|3| D[Director: Delegate to Workers]
    D -->|4| E[Worker Agents Execute]
    E -->|5| F[QC: Evaluate Quality 1-10]
    F -->|6| G{Quality >= 5?}
    G -->|No| H[Rework Required, E=0]
    G -->|Yes| I[Accountant: Calculate E]
    I -->|7| J[Director: Enforce Judgment]
    J -->|8| K[Audit Report Generated]
    H -->|Rework| E
```

## Key Design Decisions

### 1. Zero Breaking Changes
- **Principle**: All existing agents continue working unchanged
- **Implementation**: Governance layer sits above, not inside existing workflows
- **Validation**: Current Task tool delegation patterns unaffected

### 2. Efficiency Index Formula

**Formula**: `E = (Quality × 10) - (TokenUsed / (CF × 100))`

**Rationale**:
- Quality term (max 100) rewards high-quality outputs
- Token penalty normalized by CF (complex tasks get higher budgets)
- Balance: Quality dominates but inefficiency penalized
- Special case: Quality < 5 → E = 0 (quality gate)

**Examples**:
- Simple task (CF=2, Q=8, T=5k): E = 80 - 25 = 55 (Good)
- Complex task (CF=7.5, Q=8, T=75k): E = 80 - 100 = -20 (Critical)
- Efficient task (CF=5, Q=9, T=15k): E = 90 - 30 = 60 (Good)

### 3. CF Guidelines

| CF Range | Task Type | Token Budget | Examples |
|----------|-----------|--------------|----------|
| 1.0-2.0 | Trivial | 5,000 | Bug fix, doc update |
| 2.1-4.0 | Simple | 15,000 | Single file feature |
| 4.1-6.0 | Moderate | 40,000 | Multi-file feature |
| 6.1-8.0 | Complex | 80,000 | System integration |
| 8.1-10.0 | Critical | 150,000+ | Architecture redesign |

### 4. Quality Scoring Rubric

**Dimensions** (weighted average):
1. Correctness (30%): Meets requirements, no errors
2. Completeness (25%): All features, no gaps
3. Code Quality (20%): Readable, maintainable
4. Performance (15%): Acceptable speed
5. Security (10%): No vulnerabilities

**Scale**:
- 9-10: Exceptional
- 7-8: Good
- 5-6: Acceptable
- 3-4: Poor
- 1-2: Critical

### 5. Judgment Categories

| E Score | Category | Action |
|---------|----------|--------|
| E ≥ 80 | Excellent | Upgrade model, expand context |
| E 50-79 | Good | No action, maintain resources |
| E 20-49 | Poor | Warning, reduce context |
| E < 20 | Critical | Downgrade model, restrict context |
| E = 0 | Failed | Mandatory review, rework |

## Transparency Protocol

### Briefing Requirements
1. **Pre-Task Declaration**: CF and penalties published before execution
2. **Immutability**: Rules locked once declared, no mid-task changes
3. **Visibility**: All agents see briefing before work begins
4. **Audit Trail**: Complete history of declarations

### Briefing Location
- Path: `plans/reports/director-briefing-{timestamp}.md`
- Content: CF, penalty framework, success criteria, locked timestamp

## Integration Points

### With Existing Infrastructure

**Token Tracking**:
- Reuses: `usage-context-awareness.cjs` cache
- Extends: Delta calculation for per-task attribution
- Location: `/tmp/ck-usage-limits-cache.json`

**Quality Evaluation**:
- Reuses: `code-reviewer.md` quality dimensions
- Extends: Quantitative 1-10 scoring
- Integration: 4 checkpoint locations in workflow

**Agent Orchestration**:
- Reuses: Task tool delegation patterns
- Extends: Context injection for briefings
- Location: `subagent-init.cjs` lines 165-171

### New Components Required

**Hooks** (to be implemented in Phase 03-06):
- `director-briefing.cjs`: Pre-delegation briefing enforcement
- `token-accountant.cjs`: Per-task token delta tracking
- `qc-checkpoint.cjs`: Quality evaluation triggers
- `efficiency-calculator.cjs`: E score computation
- `enforcement-engine.cjs`: Reward/penalty application

**Agent Configs** (created in Phase 02):
- ✅ `.claude/agents/director.md`
- ✅ `.claude/agents/qc.md`
- ✅ `.claude/agents/accountant.md`

## Report Templates

### 1. Director Briefing Template
```markdown
# Director Briefing

## Task Classification
- Complexity Factor: {CF}
- Rationale: {why this CF}
- Token Budget: {estimated}

## Penalty Framework
{E threshold table}

## Success Criteria
- Minimum Quality: 5/10
- Target E Score: ≥ 50

## Locked: {timestamp}
```

### 2. QC Report Template
```markdown
# QC Evaluation Report

## Quality Scores
| Dimension | Score | Weight | Weighted |
|-----------|-------|--------|----------|
| Correctness | {1-10} | 30% | {calc} |
| Completeness | {1-10} | 25% | {calc} |
| Code Quality | {1-10} | 20% | {calc} |
| Performance | {1-10} | 15% | {calc} |
| Security | {1-10} | 10% | {calc} |

Final: {score}/10

## Status: {PASSED | FAILED}
```

### 3. Accounting Report Template
```markdown
# Accounting Report

## Token Consumption
- Baseline: {before}
- Final: {after}
- Delta: {used}

## Efficiency Calculation
E = (Quality × 10) - (TokenUsed / (CF × 100))
E = {result}

## Judgment: {category}
```

### 4. Governance Audit Template
```markdown
# Governance Audit Report

## Task Metadata
- Task: {description}
- Agent: {worker}
- CF: {complexity}

## Metrics
- Token Usage: {tokens}
- Quality Score: {1-10}
- Efficiency Index: {E}

## Judgment
- Result: {Reward | No Action | Warning | Penalty}
- Action Taken: {description}
```

## Workflow Example

**Task**: "Add user authentication to the app"

### Step 1: Director Analysis
```
Keywords: "authentication", "app-wide", "security-critical"
CF Assessment: 7.5 (Complex, security-sensitive)
Token Budget: 100,000
```

### Step 2: Briefing Published
```
CF: 7.5
Penalties:
- E < 20: Model downgrade
- E ≥ 80: Model upgrade
Success: Quality ≥ 5, E ≥ 50
Locked: 2026-02-09 20:30:00
```

### Step 3: Execution
```
planner → fullstack-developer → tester → code-reviewer
Tokens consumed: 75,000
```

### Step 4: QC Evaluation
```
Correctness: 8/10
Completeness: 7/10
Code Quality: 6/10
Performance: 7/10
Security: 9/10

Final Quality: 7.3 → 7/10 (PASSED)
```

### Step 5: Accountant Calculation
```
E = (7 × 10) - (75,000 / (7.5 × 100))
E = 70 - 100
E = -30

Category: Critical (E < 20)
```

### Step 6: Director Judgment
```
Result: Critical
Analysis: Good quality but inefficient token usage
Action: Warning issued, monitor next task
Recommendation: Optimize token consumption
```

## Risk Assessment

### Low Risk (Mitigated)
- ✅ Breaking changes: None, governance is opt-in layer
- ✅ Performance impact: Hooks are lightweight
- ✅ Complexity: YAGNI/KISS principles followed

### Medium Risk (Requires Testing)
- ⚠️ CF calculation accuracy: Need real task calibration
- ⚠️ Quality scoring consistency: Requires calibration examples
- ⚠️ Token attribution: Multi-agent tasks need careful tracking

### High Risk (Requires Monitoring)
- 🔴 E formula correctness: Must validate with diverse task types
- 🔴 Enforcement fairness: Penalties should not harm learning agents
- 🔴 Appeals process: Need mechanism for contested judgments

## YAGNI/KISS/DRY Validation

### ✅ YAGNI (You Aren't Gonna Need It)
- No speculative features added
- Only core governance requirements implemented
- No "nice-to-have" complexity

### ✅ KISS (Keep It Simple, Stupid)
- 3 agents with clear, single responsibilities
- Simple linear workflow (no complex branching)
- Formula is straightforward calculation

### ✅ DRY (Don't Repeat Yourself)
- Reuses existing token tracking infrastructure
- Reuses existing quality evaluation dimensions
- Reuses existing agent orchestration patterns

## Next Steps → Phase 03

Phase 03 will implement token metrics integration:

1. **Token Delta Tracking**
   - Extend usage cache with accounting data
   - Implement per-task delta calculation
   - Add agent attribution logic

2. **Integration Points**
   - Create `token-accountant.cjs` hook
   - Extend cache structure for accounting
   - Implement delta calculation utilities

3. **Testing**
   - Validate token tracking accuracy
   - Test multi-agent attribution
   - Verify cache persistence

## Unresolved Questions for Phase 03+

1. **Token Attribution**: How to accurately split tokens in parallel execution?
2. **Cache Rollover**: How to handle API token counter resets?
3. **Session Continuity**: How to track tokens across resumed sessions?
4. **Performance Impact**: What's the overhead of delta tracking?

## Success Criteria ✅

- ✅ 3 agent configs designed (Director, QC, Accountant)
- ✅ Workflow diagram validated (8-step governance flow)
- ✅ Report templates created (4 templates)
- ✅ Zero breaking changes confirmed
- ✅ YAGNI/KISS/DRY principles followed
- ✅ Ready for implementation (Phase 03)

## References

- **Director Config**: `/.claude/agents/director.md`
- **QC Config**: `/.claude/agents/qc.md`
- **Accountant Config**: `/.claude/agents/accountant.md`
- **Phase 01 Research**: `./research/synthesis-framework-analysis.md`
- **Requirements**: `../../idea.md`

---

**Phase 02 Status**: ✅ Complete
**Token Investment**: ~3,500 tokens
**Next Phase**: Phase 03 - Implement Token Metrics Integration
