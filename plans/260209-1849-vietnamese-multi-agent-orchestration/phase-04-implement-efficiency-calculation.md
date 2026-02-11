# Phase 04: Implement Efficiency Calculation Engine

## Context Links

- Phase 03: `./phase-03-implement-token-metrics-integration.md`
- Formula: `E = (Quality × 10) - (Token / (CF × 100))`
- Token calculator: `.claude/lib/token-calculator.cjs`

## Overview

**Priority**: P1
**Status**: Pending
**Effort**: 1.5h

Build robust Efficiency Index calculation with quality gates, edge case handling, and audit trail generation.

## Key Insights

**Critical Formula**:
```
E = (Quality_Score × 10) - (Token_Usage / (CF × 100))

Where:
- Quality_Score: 1-10 (from QC agent)
- Token_Usage: Integer (from task-token-tracker)
- CF: 1.0-10.0 (from Director)

Quality Gate: If Quality < 5, then E = 0 (automatic failure)
```

**Edge Cases**:
- CF = 0 → Division by zero
- Token = 0 → Unrealistic (≥1 token used)
- Quality = 0 → Zero output

## Requirements

### Functional Requirements

1. **FR-01**: Core calculation function
   - Input: Quality (1-10), Tokens (int), CF (1.0-10.0)
   - Output: E score (float)
   - Quality gate: E = 0 if Quality < 5

2. **FR-02**: Input validation
   - Quality: Must be 1-10
   - Tokens: Must be > 0
   - CF: Must be 1.0-10.0
   - Reject invalid inputs with error

3. **FR-03**: Judgment thresholds
   - E ≥ 80: Excellent → Reward
   - E 50-79: Good → No Action
   - E 20-49: Poor → Warning
   - E < 20: Critical → Penalty

4. **FR-04**: Audit report generation
   - Template-based formatting
   - Includes all metrics
   - Accountability table
   - Timestamp and task metadata

### Non-Functional Requirements

- **NFR-01**: Calculation ≤ 10ms
- **NFR-02**: Unit test coverage ≥ 95%
- **NFR-03**: Clear error messages

## Architecture

### Component Design

```
┌────────────────────────────────────────┐
│   Input Validator                      │
│   - Check Quality ∈ [1,10]             │
│   - Check Tokens > 0                   │
│   - Check CF ∈ [1.0,10.0]              │
└──────────┬─────────────────────────────┘
           │
┌──────────▼─────────────────────────────┐
│   Quality Gate                         │
│   - If Quality < 5 → E = 0             │
│   - Else → Proceed to calculation      │
└──────────┬─────────────────────────────┘
           │
┌──────────▼─────────────────────────────┐
│   E Score Calculator                   │
│   E = (Quality × 10) - (Tokens/(CF×100))│
└──────────┬─────────────────────────────┘
           │
┌──────────▼─────────────────────────────┐
│   Judgment Classifier                  │
│   - Map E score to judgment category   │
└──────────┬─────────────────────────────┘
           │
┌──────────▼─────────────────────────────┐
│   Audit Report Generator               │
│   - Format markdown report             │
│   - Include all metrics                │
└────────────────────────────────────────┘
```

### Data Flow

```
Inputs → Validate → Quality Gate → Calculate E → Classify → Generate Report
```

## Related Code Files

**To Create**:
- `.claude/lib/efficiency-calculator.cjs` (core logic)
- `.claude/lib/__tests__/efficiency-calculator.test.cjs` (tests)
- `.claude/templates/governance-audit-report.md` (template)

**To Modify**:
- `.claude/lib/token-calculator.cjs` (add E calculation)

## Implementation Steps

### 1. Create Efficiency Calculator Module

**File**: `.claude/lib/efficiency-calculator.cjs`

**Core Functions**:
```javascript
/**
 * Validate inputs for E score calculation
 */
function validateInputs(quality, tokens, cf) {
  if (quality < 1 || quality > 10) {
    throw new Error(`Quality must be 1-10, got ${quality}`);
  }
  if (tokens <= 0) {
    throw new Error(`Tokens must be > 0, got ${tokens}`);
  }
  if (cf < 1.0 || cf > 10.0) {
    throw new Error(`CF must be 1.0-10.0, got ${cf}`);
  }
  return true;
}

/**
 * Calculate Efficiency Index with quality gate
 */
function calculateEfficiencyIndex(quality, tokens, cf) {
  validateInputs(quality, tokens, cf);

  // Quality gate: < 5 → automatic failure
  if (quality < 5) {
    return {
      score: 0,
      reason: 'Quality gate failed (Quality < 5)',
      quality_penalty: true
    };
  }

  // Calculate E score
  const qualityComponent = quality * 10;
  const tokenPenalty = tokens / (cf * 100);
  const score = qualityComponent - tokenPenalty;

  return {
    score: parseFloat(score.toFixed(2)),
    reason: null,
    quality_penalty: false,
    breakdown: {
      quality_component: qualityComponent,
      token_penalty: parseFloat(tokenPenalty.toFixed(2)),
      raw_score: score
    }
  };
}

/**
 * Classify E score into judgment category
 */
function classifyJudgment(efficiencyScore) {
  if (efficiencyScore >= 80) {
    return {
      category: 'Reward',
      action: 'Increase resource allocation',
      severity: 'positive'
    };
  }
  if (efficiencyScore >= 50) {
    return {
      category: 'No Action',
      action: 'Maintain current allocation',
      severity: 'neutral'
    };
  }
  if (efficiencyScore >= 20) {
    return {
      category: 'Warning',
      action: 'Monitor performance closely',
      severity: 'caution'
    };
  }
  return {
    category: 'Penalty',
    action: 'Reduce resource allocation or restructure prompt',
    severity: 'critical'
  };
}
```

### 2. Create Test Suite

**File**: `.claude/lib/__tests__/efficiency-calculator.test.cjs`

**Test Cases**:
```javascript
describe('Efficiency Calculator', () => {
  test('Quality gate: Quality < 5 → E = 0', () => {
    const result = calculateEfficiencyIndex(4, 1000, 5.0);
    expect(result.score).toBe(0);
    expect(result.quality_penalty).toBe(true);
  });

  test('Normal calculation: Quality=8, Tokens=1000, CF=5.0', () => {
    const result = calculateEfficiencyIndex(8, 1000, 5.0);
    // E = (8×10) - (1000/(5×100)) = 80 - 2 = 78
    expect(result.score).toBe(78);
  });

  test('High efficiency: Quality=10, Tokens=500, CF=2.0', () => {
    const result = calculateEfficiencyIndex(10, 500, 2.0);
    // E = 100 - (500/200) = 100 - 2.5 = 97.5
    expect(result.score).toBe(97.5);

    const judgment = classifyJudgment(result.score);
    expect(judgment.category).toBe('Reward');
  });

  test('Low efficiency: Quality=6, Tokens=5000, CF=3.0', () => {
    const result = calculateEfficiencyIndex(6, 5000, 3.0);
    // E = 60 - (5000/300) = 60 - 16.67 = 43.33
    expect(result.score).toBeCloseTo(43.33, 2);

    const judgment = classifyJudgment(result.score);
    expect(judgment.category).toBe('Warning');
  });

  test('Invalid input: Quality out of range', () => {
    expect(() => calculateEfficiencyIndex(11, 1000, 5.0))
      .toThrow('Quality must be 1-10');
  });

  test('Invalid input: Zero tokens', () => {
    expect(() => calculateEfficiencyIndex(8, 0, 5.0))
      .toThrow('Tokens must be > 0');
  });

  test('Invalid input: CF out of range', () => {
    expect(() => calculateEfficiencyIndex(8, 1000, 15.0))
      .toThrow('CF must be 1.0-10.0');
  });
});
```

### 3. Create Audit Report Template

**File**: `.claude/templates/governance-audit-report.md`

**Template**:
```markdown
# Governance Audit Report

**Generated**: {{timestamp}}
**Task ID**: {{task_id}}

---

## Task Metadata

| Field | Value |
|-------|-------|
| Agent | {{agent_name}} |
| Complexity Factor (CF) | {{cf}} |
| Duration | {{duration_ms}}ms |
| Status | {{status}} |

## Declared Penalties

{{penalty_framework}}

---

## Execution Metrics

### Token Usage

- **Start Tokens**: {{start_tokens}}
- **End Tokens**: {{end_tokens}}
- **Task Delta**: {{token_delta}}

### Quality Assessment

- **Quality Score**: {{quality_score}} / 10
- **Quality Gate**: {{quality_gate_status}}
- **QC Comments**: {{qc_comments}}

### Efficiency Index Calculation

```
E = (Quality × 10) - (Token / (CF × 100))
E = ({{quality_score}} × 10) - ({{token_delta}} / ({{cf}} × 100))
E = {{quality_component}} - {{token_penalty}}
E = {{efficiency_score}}
```

**Breakdown**:
- Quality Component: {{quality_component}}
- Token Penalty: {{token_penalty}}
- **Final E Score**: {{efficiency_score}}

---

## Judgment

**Category**: {{judgment_category}}
**Action**: {{judgment_action}}
**Severity**: {{judgment_severity}}

{{#if quality_penalty}}
⚠️ **Quality Gate Failed**: Quality score below minimum threshold (5). E score set to 0.
{{/if}}

---

## Accountability Table

| Agent | CF | Quality | Token | E Score | Result |
|-------|-----|---------|-------|---------|--------|
| {{agent_name}} | {{cf}} | {{quality_score}} | {{token_delta}} | {{efficiency_score}} | {{judgment_category}} |

---

## Recommendations

{{#if (eq judgment_category 'Reward')}}
✅ Excellent performance. Consider:
- Increasing context window for this agent
- Upgrading to higher-tier model
- Using as reference for other agents
{{/if}}

{{#if (eq judgment_category 'No Action')}}
✓ Acceptable performance. Continue monitoring.
{{/if}}

{{#if (eq judgment_category 'Warning')}}
⚠️ Below-average performance. Investigate:
- Task complexity mismatch (CF too low?)
- Agent prompt optimization needed
- Token inefficiency sources
{{/if}}

{{#if (eq judgment_category 'Penalty')}}
🚨 Critical performance issues. Actions required:
- Reduce context window
- Downgrade to lower-tier model
- Restructure system prompt
- Review task delegation strategy
{{/if}}

---

**Director Approval**: _Pending_
```

### 4. Integrate with Accountant Agent

**Update**: `.claude/agents/accountant.md`

**Add**:
```markdown
## Implementation

Uses:
- `.claude/lib/efficiency-calculator.cjs` for E score calculation
- `.claude/templates/governance-audit-report.md` for report formatting
- `.claude/lib/token-calculator.cjs` for token metrics

Workflow:
1. Read task_id from Director request
2. Load token metrics: `plans/reports/token-metrics-{task_id}.json`
3. Load quality score: `plans/reports/qc-report-{task_id}.json`
4. Call `calculateEfficiencyIndex(quality, tokens, cf)`
5. Call `classifyJudgment(E_score)`
6. Generate report using template
7. Save to `plans/reports/governance-audit-{task_id}.md`
8. Return E score + judgment to Director
```

## Todo List

- [ ] Create efficiency-calculator.cjs module
- [ ] Implement validateInputs function
- [ ] Implement calculateEfficiencyIndex function
- [ ] Implement classifyJudgment function
- [ ] Create test suite
- [ ] Run tests (target: ≥95% coverage)
- [ ] Create audit report template
- [ ] Integrate with Accountant agent
- [ ] Test end-to-end calculation
- [ ] Document edge cases

## Success Criteria

**Definition of Done**:
1. E score calculated correctly for all test cases
2. Quality gate enforced (Quality < 5 → E = 0)
3. Input validation catches invalid data
4. Judgment classification accurate
5. Audit report generated with all fields
6. Unit tests pass with ≥95% coverage
7. Calculation ≤ 10ms

**Validation Methods**:
```bash
# Run unit tests
node .claude/lib/__tests__/efficiency-calculator.test.cjs

# Expected output:
# ✓ Quality gate: Quality < 5 → E = 0
# ✓ Normal calculation
# ✓ High efficiency → Reward
# ✓ Low efficiency → Warning
# ✓ Invalid input validation
#
# Tests: 7 passed, 7 total
# Coverage: 98.5%
```

## Risk Assessment

**Potential Issues**:
- Floating point precision errors → Mitigation: Round to 2 decimals
- Edge case: CF = 1.0, Tokens = 10M → Very large penalty → Mitigation: Document max token limits
- Division by zero if CF = 0 → Mitigation: Input validation

**Mitigation Strategies**:
- Use `toFixed(2)` for all scores
- Document CF selection guidelines
- Comprehensive input validation

## Security Considerations

- No security risks (pure calculation)
- Audit trail stored securely in plans/reports/

## Next Steps

1. Implement all functions
2. Run test suite
3. Proceed to Phase 05: Briefing protocol
