# Phase 03: Implement Token Metrics Integration

## Context Links

- Phase 02 design: `./phase-02-design-governance-architecture.md`
- Token tracking: `.claude/hooks/usage-context-awareness.cjs`
- Accountant design: Phase 02 artifacts

## Overview

**Priority**: P1
**Status**: Pending
**Effort**: 2h

Integrate existing token tracking with Accountant agent. Expose token metrics to governance workflow.

## Key Insights

**Existing Token Infrastructure**:
- `usage-context-awareness.cjs`: Fetches from Anthropic OAuth API
- Cache: `/tmp/ck-usage-limits-cache.json` (60s TTL)
- Data: `{ timestamp, status, data: { usage, limits } }`

**Integration Challenge**: Accountant needs per-task token delta, not just total usage.

## Requirements

### Functional Requirements

1. **FR-01**: Task-level token tracking
   - Capture tokens at task start
   - Capture tokens at task end
   - Calculate delta: `task_tokens = end - start`

2. **FR-02**: Accountant data access
   - Read token delta from cache/file
   - Receive CF from Director
   - Receive Quality from QC
   - Calculate E score

3. **FR-03**: Token data persistence
   - Store per-task metrics
   - Format: `{ task_id, agent, start_tokens, end_tokens, delta }`
   - Location: `plans/reports/token-metrics-{task_id}.json`

### Non-Functional Requirements

- **NFR-01**: Zero overhead when governance disabled
- **NFR-02**: Backward compatible with existing usage-context-awareness.cjs
- **NFR-03**: Token tracking ≤ 100ms latency

## Architecture

### Component Design

```
┌──────────────────────────────────────────────────┐
│        Existing: usage-context-awareness.cjs     │
│        Fetches: Total tokens from API            │
└──────────────────┬───────────────────────────────┘
                   │
┌──────────────────▼───────────────────────────────┐
│      New: task-token-tracker.cjs                 │
│      - Snapshots tokens at task start/end        │
│      - Calculates delta                          │
│      - Writes to token-metrics-{id}.json         │
└──────────────────┬───────────────────────────────┘
                   │
┌──────────────────▼───────────────────────────────┐
│      Accountant Agent                            │
│      - Reads token-metrics-{id}.json             │
│      - Receives CF from Director metadata        │
│      - Receives Quality from QC                  │
│      - Calculates E = (Q×10) - (Tokens/(CF×100)) │
└──────────────────────────────────────────────────┘
```

### Data Flow

```
Task Start → Snapshot tokens (T0) → Store
              ↓
         Execute task
              ↓
Task End → Snapshot tokens (T1) → Calculate delta (T1-T0)
              ↓
         Write token-metrics-{id}.json
              ↓
         Accountant reads file
              ↓
         Calculate E score
```

## Related Code Files

**To Create**:
- `.claude/hooks/task-token-tracker.cjs` (new hook)
- `.claude/lib/token-calculator.cjs` (calculation logic)
- `.claude/agents/accountant.md` (agent config)

**To Read**:
- `.claude/hooks/usage-context-awareness.cjs` (existing)
- `/tmp/ck-usage-limits-cache.json` (runtime cache)

**To Modify**:
- None (extend via hooks)

## Implementation Steps

### 1. Create Token Calculator Module

**File**: `.claude/lib/token-calculator.cjs`

**Purpose**: Shared logic for token operations

**Functions**:
```javascript
// Read current token usage from cache
function getCurrentTokenUsage() {
  const cache = readCache('/tmp/ck-usage-limits-cache.json');
  return cache?.data?.usage?.input_tokens + cache?.data?.usage?.output_tokens || 0;
}

// Calculate task token delta
function calculateTaskTokenDelta(startTokens, endTokens) {
  return Math.max(0, endTokens - startTokens);
}

// Calculate Efficiency Index
function calculateEfficiencyIndex(qualityScore, tokenDelta, complexityFactor) {
  if (qualityScore < 5) return 0; // Quality gate
  return (qualityScore * 10) - (tokenDelta / (complexityFactor * 100));
}

// Determine judgment from E score
function determineJudgment(efficiencyScore) {
  if (efficiencyScore >= 80) return 'Reward';
  if (efficiencyScore >= 50) return 'No Action';
  if (efficiencyScore >= 20) return 'Warning';
  return 'Penalty';
}
```

### 2. Create Task Token Tracker Hook

**File**: `.claude/hooks/task-token-tracker.cjs`

**Hook Type**: PreTaskDelegation + PostTaskCompletion

**Logic**:
```javascript
// PreTaskDelegation: Snapshot start tokens
if (hookType === 'PreTaskDelegation') {
  const startTokens = getCurrentTokenUsage();
  const taskId = generateTaskId();

  writeFile(`plans/reports/token-metrics-${taskId}.json`, {
    task_id: taskId,
    agent: input.agent,
    start_tokens: startTokens,
    start_time: Date.now(),
    cf: input.metadata?.complexity_factor || 1.0
  });

  // Inject task_id into agent context
  return { continue: true, inject: { task_id: taskId } };
}

// PostTaskCompletion: Calculate delta
if (hookType === 'PostTaskCompletion') {
  const endTokens = getCurrentTokenUsage();
  const metrics = readFile(`plans/reports/token-metrics-${input.task_id}.json`);

  metrics.end_tokens = endTokens;
  metrics.end_time = Date.now();
  metrics.token_delta = calculateTaskTokenDelta(metrics.start_tokens, endTokens);

  writeFile(`plans/reports/token-metrics-${input.task_id}.json`, metrics);

  return { continue: true };
}
```

### 3. Implement Accountant Agent

**File**: `.claude/agents/accountant.md`

**Configuration**:
```yaml
---
name: accountant
description: Tracks token usage and calculates Efficiency Index for governance workflow
model: haiku
---

## Responsibilities

1. Read token metrics from `plans/reports/token-metrics-{task_id}.json`
2. Receive Quality score from QC agent
3. Read CF from task metadata
4. Calculate Efficiency Index using formula
5. Generate audit report
6. Recommend judgment to Director

## Workflow

Step 1: Receive task_id from Director
Step 2: Read token_metrics file
Step 3: Read quality_score from QC report
Step 4: Calculate E = (Quality × 10) - (Token / (CF × 100))
Step 5: Determine judgment (Reward/No Action/Warning/Penalty)
Step 6: Write audit report
Step 7: Return E score + judgment to Director

## Output Format

Markdown report: `plans/reports/governance-audit-{task_id}.md`

Contains:
- Task metadata (CF, agent, duration)
- Token metrics (start, end, delta)
- Quality score
- Efficiency Index calculation
- Judgment recommendation
- Accountability table
```

### 4. Create Accountant Implementation Logic

**File**: `.claude/agents/accountant-impl.cjs` (helper script)

**Purpose**: Business logic for E score calculation

**Functions**:
```javascript
async function generateAuditReport(taskId) {
  // Read metrics
  const tokenMetrics = readTokenMetrics(taskId);
  const qualityScore = readQualityScore(taskId);

  // Calculate E score
  const E = calculateEfficiencyIndex(
    qualityScore,
    tokenMetrics.token_delta,
    tokenMetrics.cf
  );

  // Determine judgment
  const judgment = determineJudgment(E);

  // Generate report
  const report = formatAuditReport({
    task_id: taskId,
    agent: tokenMetrics.agent,
    cf: tokenMetrics.cf,
    token_usage: tokenMetrics.token_delta,
    quality_score: qualityScore,
    efficiency_index: E,
    judgment: judgment,
    timestamp: Date.now()
  });

  // Write to file
  writeFile(`plans/reports/governance-audit-${taskId}.md`, report);

  return { E, judgment, report };
}
```

### 5. Test Token Tracking Accuracy

**Validation Script**: `.claude/scripts/validate-token-tracking.cjs`

**Purpose**: Verify token deltas match actual usage

**Tests**:
- Spawn dummy task
- Track tokens manually
- Compare with task-token-tracker output
- Assert delta accuracy ≥ 95%

## Todo List

- [ ] Create token-calculator.cjs module
- [ ] Implement calculateEfficiencyIndex function
- [ ] Create task-token-tracker.cjs hook
- [ ] Test PreTaskDelegation snapshot
- [ ] Test PostTaskCompletion delta calculation
- [ ] Create accountant.md agent config
- [ ] Create accountant-impl.cjs helper
- [ ] Test E score calculation
- [ ] Create validation script
- [ ] Run accuracy tests
- [ ] Document integration points

## Success Criteria

**Definition of Done**:
1. Token delta tracked per task (±5% accuracy)
2. Accountant reads token metrics successfully
3. E score calculated correctly
4. Audit report generated with all fields
5. Zero breaking changes to existing agents
6. Tests pass with ≥ 95% accuracy

**Validation Methods**:
```bash
# Test token tracking
node .claude/scripts/validate-token-tracking.cjs

# Expected output:
# ✓ Token snapshot at task start: 1000
# ✓ Token snapshot at task end: 1500
# ✓ Calculated delta: 500
# ✓ Accuracy: 98.2%
```

## Risk Assessment

**Potential Issues**:
- Token API lag causes inaccurate snapshots → Mitigation: Use cache timestamps
- Cache expires mid-task → Mitigation: Increase TTL during governance tasks
- Concurrent tasks interfere → Mitigation: Task-specific metric files

**Mitigation Strategies**:
- Cache validation before snapshot
- Fallback to estimate if cache unavailable
- Atomic file writes for metrics

## Security Considerations

- Token data may reveal API usage patterns → Store in plans/reports/ (gitignored)
- No PII in token metrics

## Next Steps

1. Implement all files in order
2. Test token tracking accuracy
3. Proceed to Phase 04: Efficiency calculation engine
