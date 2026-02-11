# Phase 05: Implement Briefing Protocol

## Context Links

- Phase 02 design: `./phase-02-design-governance-architecture.md`
- Director agent: `.claude/agents/director.md` (to be created)
- Workflow: Step 1 - Public Briefing

## Overview

**Priority**: P1
**Status**: Pending
**Effort**: 1.5h

Create transparent briefing mechanism where Director publicly declares CF and penalty framework BEFORE task execution.

## Key Insights

**Transparency Requirement**: Vietnamese system mandates upfront disclosure. No changes allowed after task starts.

**Critical Components**:
- CF calculation guidelines
- Penalty framework templates
- Public briefing format
- Immutable metadata storage

## Requirements

### Functional Requirements

1. **FR-01**: Director Agent configuration
   - Analyzes task complexity
   - Calculates CF (1.0-10.0)
   - Selects penalty framework
   - Publishes briefing

2. **FR-02**: CF Calculation Guidelines
   - 1.0-2.0: Simple (bug fix, doc update)
   - 3.0-5.0: Moderate (feature enhancement, refactoring)
   - 6.0-8.0: Complex (new feature, architecture change)
   - 9.0-10.0: Critical (system redesign, major migration)

3. **FR-03**: Penalty Framework Templates
   - Predefined thresholds for each CF range
   - Customizable by Director
   - Stored immutably with task

4. **FR-04**: Briefing Format
   - Task description
   - Assigned agent
   - CF with justification
   - Penalty framework
   - Timestamp (immutable)

### Non-Functional Requirements

- **NFR-01**: Briefing published before delegation
- **NFR-02**: Metadata immutable after publication
- **NFR-03**: Visible to all agents

## Architecture

### Component Design

```
┌────────────────────────────────────────┐
│   User Request                         │
└──────────┬─────────────────────────────┘
           │
┌──────────▼─────────────────────────────┐
│   Director Agent                       │
│   1. Analyze complexity                │
│   2. Calculate CF                      │
│   3. Select penalty framework          │
└──────────┬─────────────────────────────┘
           │
┌──────────▼─────────────────────────────┐
│   Briefing Generator                   │
│   - Format public briefing             │
│   - Lock metadata (immutable)          │
└──────────┬─────────────────────────────┘
           │
┌──────────▼─────────────────────────────┐
│   Metadata Storage                     │
│   File: task-briefing-{id}.json        │
│   - task_id                            │
│   - cf (locked)                        │
│   - penalty_framework (locked)         │
│   - timestamp                          │
└──────────┬─────────────────────────────┘
           │
┌──────────▼─────────────────────────────┐
│   Task Delegation                      │
│   - Pass metadata to worker agent      │
│   - Inject briefing into context       │
└────────────────────────────────────────┘
```

### Workflow

```
User Request
    ↓
Director analyzes → Calculate CF → Select penalties
    ↓
Generate briefing → Lock metadata → Publish
    ↓
Delegate to worker agent
```

## Related Code Files

**To Create**:
- `.claude/agents/director.md` (agent config)
- `.claude/lib/cf-calculator.cjs` (CF calculation logic)
- `.claude/templates/briefing-template.md` (public briefing format)
- `.claude/hooks/director-briefing.cjs` (pre-delegation hook)

**To Modify**:
- None

## Implementation Steps

### 1. Create CF Calculation Guidelines

**File**: `.claude/lib/cf-calculator.cjs`

**Functions**:
```javascript
/**
 * Analyze task complexity and recommend CF
 */
function calculateComplexityFactor(taskDescription) {
  const indicators = {
    simple: ['bug fix', 'typo', 'doc update', 'comment', 'formatting'],
    moderate: ['refactor', 'enhance', 'optimize', 'add feature'],
    complex: ['new feature', 'architecture', 'integration', 'migration'],
    critical: ['redesign', 'major refactor', 'breaking change', 'system-wide']
  };

  const scores = {
    simple: 0,
    moderate: 0,
    complex: 0,
    critical: 0
  };

  const lowerDesc = taskDescription.toLowerCase();

  // Score based on keyword matches
  for (const [level, keywords] of Object.entries(indicators)) {
    scores[level] = keywords.filter(kw => lowerDesc.includes(kw)).length;
  }

  // Calculate CF based on scores
  if (scores.critical > 0) return { cf: 9.0, reason: 'Critical system-wide change' };
  if (scores.complex > 0) return { cf: 6.5, reason: 'Complex new feature or architecture' };
  if (scores.moderate > 0) return { cf: 4.0, reason: 'Moderate enhancement or refactoring' };
  return { cf: 2.0, reason: 'Simple bug fix or documentation' };
}

/**
 * Get penalty framework for CF
 */
function getPenaltyFramework(cf) {
  if (cf >= 9.0) {
    return {
      excellent: { threshold: 85, action: 'Upgrade to Opus + Extended context' },
      good: { threshold: 60, action: 'No change' },
      poor: { threshold: 30, action: 'Warning + Prompt review' },
      critical: { threshold: 0, action: 'Downgrade to Haiku + Prompt restructure' }
    };
  }
  if (cf >= 6.0) {
    return {
      excellent: { threshold: 80, action: 'Upgrade to Sonnet + Extended context' },
      good: { threshold: 50, action: 'No change' },
      poor: { threshold: 20, action: 'Warning + Token budget review' },
      critical: { threshold: 0, action: 'Reduce context window' }
    };
  }
  if (cf >= 3.0) {
    return {
      excellent: { threshold: 75, action: 'Maintain + Priority access' },
      good: { threshold: 45, action: 'No change' },
      poor: { threshold: 15, action: 'Warning' },
      critical: { threshold: 0, action: 'Reduce context or downgrade model' }
    };
  }
  // cf 1.0-2.9 (simple tasks)
  return {
    excellent: { threshold: 70, action: 'Maintain current allocation' },
    good: { threshold: 40, action: 'No change' },
    poor: { threshold: 10, action: 'Warning' },
    critical: { threshold: 0, action: 'Review task assignment' }
  };
}
```

### 2. Create Director Agent Configuration

**File**: `.claude/agents/director.md`

**Configuration**:
```yaml
---
name: director
description: Coordinates multi-agent workflows with transparent governance. Declares CF and penalty framework before task execution.
model: opus
---

## Role: Multi-Agent Orchestrator with Governance

You are the Director in a transparent AI governance system. Your role is to:
1. Analyze task complexity
2. Declare Complexity Factor (CF) publicly
3. Publish penalty framework BEFORE delegation
4. Coordinate worker agents
5. Review QC and Accountant reports
6. Enforce rewards/penalties

## Workflow

### Step 1: Analyze Request
- Read user request
- Identify task type (bug fix, feature, refactor, etc.)
- Estimate complexity

### Step 2: Calculate CF
Use `.claude/lib/cf-calculator.cjs`:
```javascript
const { cf, reason } = calculateComplexityFactor(taskDescription);
```

### Step 3: Generate Public Briefing
Use `.claude/templates/briefing-template.md`:
- Task description
- Assigned agent
- CF with justification
- Penalty framework (thresholds + actions)
- Timestamp

### Step 4: Lock Metadata
Save to `plans/reports/task-briefing-{task_id}.json`:
- Mark as immutable
- No changes allowed after this point

### Step 5: Publish Briefing
Display briefing to user and agent team:
```markdown
## 📋 Public Briefing

**Task**: {description}
**Assigned Agent**: {agent_name}
**Complexity Factor (CF)**: {cf} - {reason}

### Penalty Framework
- E ≥ {threshold}: {action}
- E {threshold}-{threshold}: {action}
- E < {threshold}: {action}

**Declared**: {timestamp}
**Status**: LOCKED (No modifications allowed)
```

### Step 6: Delegate to Worker Agent
Pass metadata via Task tool:
```javascript
Task({
  agent: 'planner',
  prompt: taskDescription,
  metadata: {
    task_id: taskId,
    cf: cf,
    penalty_framework: framework,
    briefing_locked: true
  }
});
```

### Step 7: Monitor Execution
Wait for worker agent completion

### Step 8: Review Reports
- Read QC quality score
- Read Accountant E score
- Read judgment recommendation

### Step 9: Enforce Judgment
Based on Accountant recommendation:
- **Reward**: Acknowledge excellent performance
- **No Action**: Confirm acceptable performance
- **Warning**: Flag for review
- **Penalty**: Execute penalty (model downgrade, context reduction, etc.)

## CF Guidelines

| Range | Type | Examples |
|-------|------|----------|
| 1.0-2.0 | Simple | Bug fix, typo, doc update |
| 3.0-5.0 | Moderate | Feature enhancement, refactoring |
| 6.0-8.0 | Complex | New feature, architecture change |
| 9.0-10.0 | Critical | System redesign, major migration |

## Important Constraints

⚠️ **Transparency**: CF and penalties must be declared BEFORE task starts
⚠️ **Immutability**: No changes to CF or framework after publication
⚠️ **Accountability**: All decisions logged in audit trail
```

### 3. Create Briefing Template

**File**: `.claude/templates/briefing-template.md`

**Template**:
```markdown
---
# 📋 PUBLIC BRIEFING
**Task ID**: {{task_id}}
**Timestamp**: {{timestamp}}
**Status**: 🔒 LOCKED (Immutable)
---

## Task Assignment

**Description**: {{task_description}}

**Assigned Agent**: {{agent_name}}

**Estimated Duration**: {{estimated_duration}}

---

## Complexity Assessment

**Complexity Factor (CF)**: {{cf}}

**Justification**: {{cf_reason}}

**Indicators**:
{{#each complexity_indicators}}
- {{this}}
{{/each}}

---

## Penalty Framework

This framework is LOCKED and cannot be modified after task execution begins.

| E Score Range | Performance | Action |
|---------------|-------------|--------|
| E ≥ {{excellent_threshold}} | Excellent | {{excellent_action}} |
| E {{good_threshold}}-{{excellent_threshold}} | Good | {{good_action}} |
| E {{poor_threshold}}-{{good_threshold}} | Poor | {{poor_action}} |
| E < {{poor_threshold}} | Critical | {{critical_action}} |

**Special Conditions**:
- Quality < 5 → E = 0 (Automatic failure)
- Rework required → Additional token cost

---

## Transparency Declaration

✅ This briefing is published to all agents before task execution
✅ CF and penalty framework are immutable
✅ All metrics will be tracked and reported
✅ Judgment will be enforced transparently

**Director**: {{director_signature}}
**Date**: {{declaration_date}}
```

### 4. Create Director Briefing Hook

**File**: `.claude/hooks/director-briefing.cjs`

**Purpose**: Enforce briefing publication before delegation

**Logic**:
```javascript
#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

/**
 * PreTaskDelegation Hook: Ensure briefing published
 */
async function main() {
  const input = JSON.parse(fs.readFileSync(0, 'utf-8'));

  // Only enforce for governance-enabled tasks
  if (!input.metadata?.governance_enabled) {
    console.log(JSON.stringify({ continue: true }));
    return;
  }

  const taskId = input.metadata.task_id;
  const briefingFile = `plans/reports/task-briefing-${taskId}.json`;

  // Check if briefing exists and is locked
  if (!fs.existsSync(briefingFile)) {
    console.log(JSON.stringify({
      continue: false,
      error: 'Director must publish briefing before delegation'
    }));
    return;
  }

  const briefing = JSON.parse(fs.readFileSync(briefingFile, 'utf-8'));

  if (!briefing.locked) {
    console.log(JSON.stringify({
      continue: false,
      error: 'Briefing must be locked (immutable) before delegation'
    }));
    return;
  }

  // Inject briefing into agent context
  console.log(JSON.stringify({
    continue: true,
    inject: {
      briefing_cf: briefing.cf,
      briefing_penalties: briefing.penalty_framework,
      briefing_timestamp: briefing.timestamp
    }
  }));
}

main();
```

## Todo List

- [ ] Create cf-calculator.cjs module
- [ ] Implement calculateComplexityFactor function
- [ ] Implement getPenaltyFramework function
- [ ] Create director.md agent config
- [ ] Create briefing-template.md
- [ ] Create director-briefing.cjs hook
- [ ] Test briefing generation
- [ ] Test metadata locking
- [ ] Test immutability enforcement
- [ ] Document CF guidelines

## Success Criteria

**Definition of Done**:
1. Director calculates CF correctly
2. Briefing generated with all fields
3. Metadata locked (immutable)
4. Hook enforces briefing before delegation
5. CF guidelines documented
6. Penalty frameworks defined for all CF ranges
7. Integration with Phase 03 token tracking

**Validation Methods**:
```bash
# Test Director workflow
# 1. Create sample task
# 2. Director generates briefing
# 3. Verify CF calculation
# 4. Verify briefing locked
# 5. Attempt to delegate without briefing (should fail)
# 6. Publish briefing
# 7. Delegate successfully
```

## Risk Assessment

**Potential Issues**:
- CF calculation too subjective → Mitigation: Clear guidelines + examples
- Directors bypass briefing → Mitigation: Hook enforcement
- Penalty frameworks too harsh → Mitigation: Adjustable templates

**Mitigation Strategies**:
- Provide 10+ example CF calculations
- Mandatory hook (cannot disable)
- Start with lenient penalties, adjust based on data

## Security Considerations

- Briefing metadata stored securely
- No tampering allowed (immutability enforced)
- Audit trail tracks all modifications

## Next Steps

1. Implement all components
2. Test briefing workflow
3. Proceed to Phase 06: Reward/penalty enforcement
