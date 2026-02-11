# Vietnamese Multi-Agent Orchestration - Quick Start Guide

**Version:** 1.0
**Status:** Production Ready
**Date:** 2026-02-09

## Overview

Transparent AI governance system with economic incentives for multi-agent workflows. Implements Vietnamese principles: transparency, immutability, accountability, and fairness.

## Quick Start

### 1. Run All Tests
```bash
# Validate complete system
node .claude/scripts/validate-token-tracking.cjs      # 28 tests
node .claude/scripts/test-enforcement-engine.cjs      # 61 tests
node .claude/scripts/integration-validation.cjs       # 64 tests

# Expected: 153/153 tests passed ✅
```

### 2. Check Configuration
```bash
# View agent resources
cat .claude/config/agent-resources.json

# View agent configs
cat .claude/agents/director.md
cat .claude/agents/qc.md
cat .claude/agents/accountant.md
```

### 3. Understand the Workflow
```
User Request
    ↓
Director Briefing (CF calculation, lock rules)
    ↓
Task Execution (token tracking)
    ↓
QC Evaluation (quality scoring)
    ↓
Accountant Report (E calculation, audit)
    ↓
Director Enforcement (rewards/penalties)
```

## Core Concepts

### Efficiency Index (E)
```
E = (Quality × 10) - (TokenUsed / (CF × 100))

Quality: 1-10 scale (minimum: 5)
TokenUsed: Actual tokens consumed
CF: Complexity Factor (1.0-10.0)
```

### Complexity Factor (CF)
```
1.0-2.0  Trivial   (typo fix, doc update)
2.1-4.0  Simple    (single file change)
4.1-6.0  Moderate  (multi-file feature)
6.1-8.0  Complex   (system integration)
8.1-10.0 Critical  (architecture redesign)
```

### Judgments & Actions
```
E ≥ 80       Excellent  → Model upgrade, context +20%
50 ≤ E < 80  Good       → Maintain resources
20 ≤ E < 50  Poor       → Monitor, flag review
E < 20       Critical   → Model downgrade, context -20%
Q < 5        Failed     → Mandatory rework
```

## Usage Examples

### Example 1: Simple Task (High Quality)
```
Task: "Fix typo in README"
CF: 1.5 (Trivial)
Quality: 9/10
Tokens: 500

E = (9 × 10) - (500 / (1.5 × 100))
E = 90 - 3.33 = 86.67

Judgment: Excellent (E ≥ 80)
Action: Upgrade model, +20% context
```

### Example 2: Complex Task (Low Quality)
```
Task: "Implement microservice architecture"
CF: 8.5 (Critical)
Quality: 4/10 (below threshold)
Tokens: 15000

E = 0 (Quality < 5 → quality gate)

Judgment: Failed
Action: Mandatory rework required
```

### Example 3: Moderate Task (Good Performance)
```
Task: "Add API endpoint with tests"
CF: 5.0 (Moderate)
Quality: 7/10
Tokens: 3000

E = (7 × 10) - (3000 / (5.0 × 100))
E = 70 - 6 = 64

Judgment: Good (50 ≤ E < 80)
Action: No changes, maintain resources
```

## File Locations

### Code Modules
```
.claude/hooks/lib/
├── token-calculator.cjs           # E formula calculations
├── audit-report-generator.cjs     # Audit reports
├── director-briefing-generator.cjs # CF calculation, briefings
├── enforcement-engine.cjs         # Reward/penalty execution
└── enforcement-formatter.cjs      # Enforcement formatting
```

### Configuration
```
.claude/config/
└── agent-resources.json  # Agent tiers, context limits

.claude/agents/
├── director.md    # Orchestration, enforcement
├── qc.md          # Quality evaluation
└── accountant.md  # E calculation, audits
```

### Templates
```
.claude/templates/
├── governance-audit-report.md  # Audit template
└── director-briefing.md        # Briefing template
```

### Tests
```
.claude/scripts/
├── validate-token-tracking.cjs    # 28 tests
├── test-enforcement-engine.cjs    # 61 tests
└── integration-validation.cjs     # 64 tests
```

## API Reference

### Token Calculator
```javascript
const { calculateEfficiencyIndex, determineJudgment } =
  require('./.claude/hooks/lib/token-calculator.cjs');

// Calculate E score
const E = calculateEfficiencyIndex(quality, tokenDelta, cf);
// Returns: number

// Determine judgment category
const judgment = determineJudgment(E);
// Returns: "Excellent" | "Good" | "Poor" | "Critical" | "Failed"
```

### Enforcement Engine
```javascript
const { enforceJudgment } =
  require('./.claude/hooks/lib/enforcement-engine.cjs');

// Execute enforcement
const result = enforceJudgment(agentName, judgmentCategory);
// Returns: { agent, actions, backupPath, judgment, timestamp }
```

### CF Calculator
```javascript
const { calculateCF, generateBriefing } =
  require('./.claude/hooks/lib/director-briefing-generator.cjs');

// Calculate CF from task description
const cf = calculateCF("Add user authentication");
// Returns: number (1.0-10.0)

// Generate briefing
const briefing = generateBriefing({
  taskDescription: "...",
  briefingId: "task-001",
  agentList: "planner, developer"
});
// Returns: briefing object
```

## Monitoring

### Check Enforcement Logs
```bash
# View recent enforcement actions
ls -lt plans/reports/enforcement-*.json | head -5

# View specific enforcement
cat plans/reports/enforcement-task-001.json
```

### Check Audit Reports
```bash
# View recent audits
ls -lt plans/reports/governance-audit-*.md | head -5

# View specific audit
cat plans/reports/governance-audit-task-001.md
```

### Check Agent Resources
```bash
# Current resource allocation
jq '.agents' .claude/config/agent-resources.json

# Check specific agent
jq '.agents.planner' .claude/config/agent-resources.json
```

## Troubleshooting

### Issue: Tests Failing
```bash
# Run each test suite individually to isolate
node .claude/scripts/validate-token-tracking.cjs
node .claude/scripts/test-enforcement-engine.cjs
node .claude/scripts/integration-validation.cjs
```

### Issue: Config Not Found
```bash
# Verify config exists
ls -la .claude/config/agent-resources.json

# Restore from backup if needed
cp .claude/config/agent-resources.backup-*.json \
   .claude/config/agent-resources.json
```

### Issue: Enforcement Not Working
```bash
# Check agent exists in config
jq '.agents | keys' .claude/config/agent-resources.json

# View enforcement logs for errors
cat plans/reports/enforcement-*.json | jq '.actions'
```

## Best Practices

### 1. Always Lock Briefings
- Generate briefing before task execution
- Lock timestamp to prevent modifications
- Make CF and penalties visible upfront

### 2. Monitor Quality Thresholds
- Ensure Q ≥ 5 (minimum threshold)
- Low quality = automatic failure
- Review quality scoring dimensions

### 3. Track Token Consumption
- Monitor actual vs budgeted tokens
- CF × 100 × 10 = maximum budget for Q=10
- Optimize token usage for better E scores

### 4. Review Enforcement Actions
- Check enforcement logs regularly
- Verify resource modifications
- Use backups to revert if needed

### 5. Maintain Audit Trail
- Keep complete history of judgments
- Document rationale for decisions
- Use for trend analysis and improvements

## Advanced Usage

### Revert Enforcement
```javascript
const { revertEnforcement } =
  require('./.claude/hooks/lib/enforcement-engine.cjs');

// Revert using backup path
const result = revertEnforcement(backupPath);
// Restores previous resource configuration
```

### Custom CF Calculation
```javascript
// Override calculated CF
const briefing = generateBriefing({
  taskDescription: "Complex task",
  briefingId: "task-001",
  complexityFactor: 7.5  // Manual override
});
```

### Generate Audit Report
```javascript
const { generateReportData } =
  require('./.claude/hooks/lib/audit-report-generator.cjs');

const report = generateReportData({
  taskId: "task-001",
  agentName: "planner",
  qualityScore: 8,
  tokenDelta: 5000,
  complexityFactor: 5.0
});
```

## Support

### Documentation
- Full project summary: `plans/.../FINAL-PROJECT-SUMMARY.md`
- Phase implementations: `plans/.../phase-XX-implementation-summary.md`
- Agent guides: `.claude/agents/*.md`

### Testing
- Run all tests to verify system integrity
- Check test output for detailed error messages
- Review integration validation for workflow issues

### Configuration
- Modify `agent-resources.json` for resource limits
- Update agent configs for role changes
- Customize templates for report formatting

---

**System Status:** Production Ready
**Test Coverage:** 153/153 tests passed (100%)
**Documentation:** Complete
**Version:** 1.0 (2026-02-09)
