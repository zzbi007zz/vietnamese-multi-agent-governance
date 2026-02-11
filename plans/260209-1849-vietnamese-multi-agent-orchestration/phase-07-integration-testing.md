# Phase 07: Integration Testing

## Context Links

- All previous phases: `./phase-01-*.md` through `./phase-06-*.md`
- Complete workflow: Director → Worker → QC → Accountant → Director
- Test environment: `/Users/february10/Documents/agents`

## Overview

**Priority**: P1
**Status**: Pending
**Effort**: 1h

End-to-end testing of complete Vietnamese Multi-Agent Orchestration System with all governance components integrated.

## Key Insights

**Complete Workflow**:
1. Director analyzes task → Calculates CF → Publishes briefing
2. Worker agent executes task (token tracking active)
3. QC agent scores quality (1-10 scale)
4. Accountant calculates E score and generates audit
5. Director enforces judgment (reward/penalty)

**Critical Integration Points**:
- Token tracking (Phase 03) ↔ Accountant (Phase 04)
- Quality scoring (Phase 03) ↔ E calculation (Phase 04)
- Briefing metadata (Phase 05) ↔ CF in calculations
- Judgment (Phase 04) ↔ Enforcement (Phase 06)

## Requirements

### Functional Requirements

1. **FR-01**: End-to-end workflow test
   - Complete 5-step governance process
   - All agents coordinate correctly
   - All data flows properly

2. **FR-02**: Component integration tests
   - Token tracking → Accountant
   - QC scoring → E calculation
   - Briefing → Task metadata
   - Judgment → Enforcement

3. **FR-03**: Edge case testing
   - Quality < 5 (quality gate)
   - CF edge values (1.0, 10.0)
   - Token tracking failures
   - Concurrent tasks

4. **FR-04**: Performance validation
   - Workflow completion time
   - Token tracking accuracy
   - Enforcement latency

### Non-Functional Requirements

- **NFR-01**: All tests automated
- **NFR-02**: Test coverage ≥ 90%
- **NFR-03**: No breaking changes to existing agents

## Architecture

### Test Strategy

```
┌─────────────────────────────────────────┐
│   Test Suite Organization               │
├─────────────────────────────────────────┤
│ 1. Unit Tests                           │
│    - CF calculator                      │
│    - E score calculator                 │
│    - Enforcement engine                 │
├─────────────────────────────────────────┤
│ 2. Integration Tests                    │
│    - Token tracking + Accountant        │
│    - QC + E calculation                 │
│    - Briefing + Metadata                │
├─────────────────────────────────────────┤
│ 3. End-to-End Tests                     │
│    - Complete governance workflow       │
│    - Multiple concurrent tasks          │
│    - Reward/penalty scenarios           │
├─────────────────────────────────────────┤
│ 4. Performance Tests                    │
│    - Token tracking accuracy            │
│    - Workflow latency                   │
│    - Enforcement speed                  │
└─────────────────────────────────────────┘
```

## Related Code Files

**To Create**:
- `.claude/tests/integration/governance-workflow.test.cjs`
- `.claude/tests/integration/token-tracking.test.cjs`
- `.claude/tests/integration/enforcement.test.cjs`
- `.claude/tests/e2e/complete-workflow.test.cjs`
- `.claude/scripts/run-governance-tests.sh`

**To Validate**:
- All Phase 03-06 implementations
- Existing agent system (no breaking changes)

## Implementation Steps

### 1. Create Unit Test Suite

**File**: `.claude/lib/__tests__/governance-suite.test.cjs`

**Tests**:
```javascript
const { calculateComplexityFactor, getPenaltyFramework } = require('../cf-calculator.cjs');
const { calculateEfficiencyIndex, classifyJudgment } = require('../efficiency-calculator.cjs');
const { enforceJudgment } = require('../enforcement-engine.cjs');

describe('Governance Unit Tests', () => {
  describe('CF Calculator', () => {
    test('Simple task → CF 1.0-2.0', () => {
      const result = calculateComplexityFactor('Fix typo in README');
      expect(result.cf).toBeGreaterThanOrEqual(1.0);
      expect(result.cf).toBeLessThanOrEqual(2.0);
    });

    test('Complex task → CF 6.0-8.0', () => {
      const result = calculateComplexityFactor('Add new authentication system');
      expect(result.cf).toBeGreaterThanOrEqual(6.0);
      expect(result.cf).toBeLessThanOrEqual(8.0);
    });
  });

  describe('E Score Calculator', () => {
    test('Quality gate: Q<5 → E=0', () => {
      const result = calculateEfficiencyIndex(4, 1000, 5.0);
      expect(result.score).toBe(0);
      expect(result.quality_penalty).toBe(true);
    });

    test('High efficiency scenario', () => {
      const result = calculateEfficiencyIndex(9, 500, 3.0);
      const judgment = classifyJudgment(result.score);
      expect(judgment.category).toBe('Reward');
    });
  });

  describe('Enforcement Engine', () => {
    test('Reward execution', () => {
      const result = enforceJudgment('planner', 'Reward');
      expect(result.actions).toContainEqual(
        expect.objectContaining({ type: 'model_upgrade' })
      );
    });

    test('Penalty execution', () => {
      const result = enforceJudgment('developer', 'Penalty');
      expect(result.actions).toContainEqual(
        expect.objectContaining({ type: 'model_downgrade' })
      );
    });
  });
});
```

### 2. Create Integration Tests

**File**: `.claude/tests/integration/governance-workflow.test.cjs`

**Tests**:
```javascript
const { spawn } = require('child_process');
const fs = require('fs');

describe('Governance Integration Tests', () => {
  test('Director → Briefing → Metadata', async () => {
    // Spawn Director agent
    const taskId = 'test-' + Date.now();

    // Verify briefing created
    const briefingPath = `plans/reports/task-briefing-${taskId}.json`;
    expect(fs.existsSync(briefingPath)).toBe(true);

    // Verify metadata locked
    const briefing = JSON.parse(fs.readFileSync(briefingPath));
    expect(briefing.locked).toBe(true);
  });

  test('Token Tracking → Accountant', async () => {
    const taskId = 'test-' + Date.now();

    // Simulate task execution
    // ... token tracking should capture delta

    // Verify token metrics file
    const metricsPath = `plans/reports/token-metrics-${taskId}.json`;
    expect(fs.existsSync(metricsPath)).toBe(true);

    const metrics = JSON.parse(fs.readFileSync(metricsPath));
    expect(metrics.token_delta).toBeGreaterThan(0);
  });

  test('QC → E Calculation → Judgment', async () => {
    // Simulate QC scoring
    const quality = 8;
    const tokens = 1000;
    const cf = 5.0;

    // Calculate E
    const result = calculateEfficiencyIndex(quality, tokens, cf);
    expect(result.score).toBeCloseTo(78, 1);

    // Classify judgment
    const judgment = classifyJudgment(result.score);
    expect(judgment.category).toBe('No Action');
  });
});
```

### 3. Create End-to-End Test

**File**: `.claude/tests/e2e/complete-workflow.test.cjs`

**Full Workflow Test**:
```javascript
describe('Complete Governance Workflow E2E', () => {
  test('High-quality simple task → Reward', async () => {
    const taskDesc = 'Fix typo in documentation';

    // Step 1: Director briefing
    const briefing = await directorAnalyzeTask(taskDesc);
    expect(briefing.cf).toBeLessThanOrEqual(3.0);

    // Step 2: Worker execution (mocked)
    const workResult = {
      output: 'Fixed typo in docs/README.md',
      tokens_used: 150
    };

    // Step 3: QC scoring
    const qualityScore = 9; // High quality

    // Step 4: Accountant calculation
    const audit = await accountantCalculate(
      briefing.cf,
      qualityScore,
      workResult.tokens_used
    );
    expect(audit.efficiency_score).toBeGreaterThan(80);

    // Step 5: Enforcement
    const enforcement = await directorEnforce(audit.judgment);
    expect(enforcement.actions).toContainEqual(
      expect.objectContaining({ type: 'model_upgrade' })
    );
  }, 30000);

  test('Low-quality complex task → Penalty', async () => {
    const taskDesc = 'Implement new microservice architecture';

    // Director briefing
    const briefing = await directorAnalyzeTask(taskDesc);
    expect(briefing.cf).toBeGreaterThanOrEqual(7.0);

    // Worker execution (high token usage)
    const workResult = {
      output: 'Partial implementation',
      tokens_used: 15000
    };

    // QC scoring (low quality)
    const qualityScore = 4; // Below threshold

    // Accountant calculation
    const audit = await accountantCalculate(
      briefing.cf,
      qualityScore,
      workResult.tokens_used
    );
    expect(audit.efficiency_score).toBe(0); // Quality gate

    // Enforcement
    const enforcement = await directorEnforce(audit.judgment);
    expect(enforcement.actions).toContainEqual(
      expect.objectContaining({ type: 'model_downgrade' })
    );
  }, 30000);

  test('Concurrent tasks with different CFs', async () => {
    const tasks = [
      { desc: 'Simple bug fix', expected_cf: 2.0 },
      { desc: 'Complex refactoring', expected_cf: 7.0 },
      { desc: 'Doc update', expected_cf: 1.5 }
    ];

    // Process all tasks in parallel
    const results = await Promise.all(
      tasks.map(task => completeGovernanceWorkflow(task.desc))
    );

    // Verify all completed successfully
    expect(results).toHaveLength(3);
    results.forEach(result => {
      expect(result.audit_report).toBeDefined();
      expect(result.enforcement_log).toBeDefined();
    });
  }, 60000);
});
```

### 4. Create Performance Tests

**File**: `.claude/tests/performance/governance-metrics.test.cjs`

**Performance Validation**:
```javascript
describe('Governance Performance Tests', () => {
  test('Token tracking accuracy ≥95%', async () => {
    const iterations = 10;
    const accuracies = [];

    for (let i = 0; i < iterations; i++) {
      const actual = await measureActualTokens();
      const tracked = await getTrackedTokens();

      const accuracy = (tracked / actual) * 100;
      accuracies.push(accuracy);
    }

    const avgAccuracy = accuracies.reduce((a, b) => a + b) / accuracies.length;
    expect(avgAccuracy).toBeGreaterThanOrEqual(95);
  });

  test('E calculation latency ≤10ms', async () => {
    const startTime = Date.now();

    for (let i = 0; i < 100; i++) {
      calculateEfficiencyIndex(8, 1000, 5.0);
    }

    const endTime = Date.now();
    const avgLatency = (endTime - startTime) / 100;

    expect(avgLatency).toBeLessThanOrEqual(10);
  });

  test('Enforcement execution ≤1s', async () => {
    const startTime = Date.now();

    await enforceJudgment('planner', 'Reward');

    const duration = Date.now() - startTime;
    expect(duration).toBeLessThanOrEqual(1000);
  });
});
```

### 5. Create Test Runner Script

**File**: `.claude/scripts/run-governance-tests.sh`

**Script**:
```bash
#!/bin/bash
set -e

echo "🧪 Running Governance System Tests"
echo "=================================="

# Unit tests
echo "→ Running unit tests..."
node .claude/lib/__tests__/governance-suite.test.cjs

# Integration tests
echo "→ Running integration tests..."
node .claude/tests/integration/governance-workflow.test.cjs
node .claude/tests/integration/token-tracking.test.cjs
node .claude/tests/integration/enforcement.test.cjs

# E2E tests
echo "→ Running end-to-end tests..."
node .claude/tests/e2e/complete-workflow.test.cjs

# Performance tests
echo "→ Running performance tests..."
node .claude/tests/performance/governance-metrics.test.cjs

echo ""
echo "✅ All tests passed!"
echo ""
echo "Test Summary:"
echo "- Unit Tests: PASS"
echo "- Integration Tests: PASS"
echo "- E2E Tests: PASS"
echo "- Performance Tests: PASS"
```

### 6. Validation Checklist

**Pre-deployment Checks**:
```markdown
## Validation Checklist

### Component Tests
- [ ] CF calculator produces correct ranges (1.0-10.0)
- [ ] E score calculator enforces quality gate (Q<5 → E=0)
- [ ] Enforcement engine modifies resources correctly
- [ ] Token tracking accuracy ≥95%

### Integration Tests
- [ ] Director briefing published before delegation
- [ ] Briefing metadata locked (immutable)
- [ ] Token metrics captured correctly
- [ ] QC scoring integrated with E calculation
- [ ] Judgment classification accurate

### Workflow Tests
- [ ] Complete 5-step governance process
- [ ] Reward scenario: High Q, Low tokens → Upgrade
- [ ] Penalty scenario: Low Q or High tokens → Downgrade
- [ ] Warning scenario: Medium E score → Monitor
- [ ] Concurrent tasks don't interfere

### Performance Tests
- [ ] Token tracking ≥95% accurate
- [ ] E calculation ≤10ms
- [ ] Enforcement ≤1s
- [ ] No memory leaks

### Compatibility Tests
- [ ] Existing agents unaffected
- [ ] No breaking changes
- [ ] Backward compatible
```

## Todo List

- [ ] Create unit test suite
- [ ] Create integration tests
- [ ] Create E2E tests
- [ ] Create performance tests
- [ ] Create test runner script
- [ ] Run all tests
- [ ] Fix any failures
- [ ] Validate checklist
- [ ] Document test results
- [ ] Generate final report

## Success Criteria

**Definition of Done**:
1. All unit tests pass (≥95% coverage)
2. All integration tests pass
3. E2E workflow test completes successfully
4. Performance benchmarks met
5. No breaking changes to existing system
6. Validation checklist 100% complete
7. Test documentation created

**Validation Methods**:
```bash
# Run complete test suite
./claude/scripts/run-governance-tests.sh

# Expected output:
# ✅ Unit Tests: 15/15 passed
# ✅ Integration Tests: 8/8 passed
# ✅ E2E Tests: 3/3 passed
# ✅ Performance Tests: 3/3 passed
#
# Total: 29/29 tests passed
# Coverage: 96.2%
```

## Risk Assessment

**Potential Issues**:
- Flaky tests due to timing → Mitigation: Add retries, increase timeouts
- Token tracking inaccurate in tests → Mitigation: Use mock API
- Concurrent test failures → Mitigation: Isolated test environments

**Mitigation Strategies**:
- Mock external dependencies (Anthropic API)
- Isolated test data directories
- Cleanup after each test
- Retry logic for flaky tests

## Security Considerations

- Test data isolated from production
- No real API keys in tests
- Test reports not committed to git

## Next Steps

1. Run complete test suite
2. Document results
3. Fix any failures
4. Generate implementation summary
5. Plan deployment strategy
