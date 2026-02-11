# Phase 06: Implement Reward/Penalty System

## Context Links

- Phase 04: `./phase-04-implement-efficiency-calculation.md`
- Phase 05: `./phase-05-implement-briefing-protocol.md`
- Judgment classification: Reward/No Action/Warning/Penalty

## Overview

**Priority**: P1
**Status**: Pending
**Effort**: 2h

Build automated reward/penalty enforcement system that modifies agent resources based on Efficiency Index.

## Key Insights

**Judgment Categories** (from Phase 04):
- E ≥ 80: Reward → Increase resources
- E 50-79: No Action → Maintain
- E 20-49: Warning → Monitor
- E < 20: Penalty → Reduce resources

**Resource Modifications**:
- Model tier (Opus → Sonnet → Haiku)
- Context window size
- System prompt restructuring
- Priority access

## Requirements

### Functional Requirements

1. **FR-01**: Reward Actions
   - Upgrade model tier (if applicable)
   - Increase context window
   - Grant priority access
   - Log positive feedback

2. **FR-02**: Penalty Actions
   - Downgrade model tier
   - Reduce context window
   - Restructure system prompt
   - Add monitoring

3. **FR-03**: Warning Actions
   - Flag for review
   - No immediate resource changes
   - Increase monitoring frequency

4. **FR-04**: Enforcement Logging
   - Record all actions taken
   - Store before/after state
   - Audit trail in reports

### Non-Functional Requirements

- **NFR-01**: Automated enforcement (no manual intervention)
- **NFR-02**: Reversible actions (can undo penalties)
- **NFR-03**: Enforcement ≤ 1s latency

## Architecture

### Component Design

```
┌────────────────────────────────────────┐
│   Accountant Report                    │
│   - E score                            │
│   - Judgment category                  │
└──────────┬─────────────────────────────┘
           │
┌──────────▼─────────────────────────────┐
│   Director Review                      │
│   - Read judgment recommendation       │
│   - Approve enforcement                │
└──────────┬─────────────────────────────┘
           │
┌──────────▼─────────────────────────────┐
│   Enforcement Engine                   │
│   - Map judgment → actions             │
│   - Execute resource modifications     │
└──────────┬─────────────────────────────┘
           │
     ┌─────┴─────┐
     │           │
┌────▼────┐ ┌───▼────┐
│ Reward  │ │Penalty │
│ Actions │ │Actions │
└────┬────┘ └───┬────┘
     │          │
┌────▼──────────▼────┐
│   Agent Resource   │
│   Configuration    │
│   - Model tier     │
│   - Context size   │
│   - Prompt         │
└────────────────────┘
```

### Workflow

```
E Score → Judgment → Director Approval → Enforcement → Log Action
```

## Related Code Files

**To Create**:
- `.claude/lib/enforcement-engine.cjs` (core logic)
- `.claude/hooks/judgment-enforcer.cjs` (post-judgment hook)
- `.claude/config/agent-resources.json` (resource definitions)
- `.claude/lib/resource-modifier.cjs` (resource management)

**To Modify**:
- None (extend via new components)

## Implementation Steps

### 1. Create Resource Configuration

**File**: `.claude/config/agent-resources.json`

**Schema**:
```json
{
  "agents": {
    "planner": {
      "current_tier": "opus",
      "current_context": 200000,
      "upgrade_tier": null,
      "downgrade_tier": "sonnet",
      "max_context": 200000,
      "min_context": 50000
    },
    "developer": {
      "current_tier": "sonnet",
      "current_context": 150000,
      "upgrade_tier": "opus",
      "downgrade_tier": "haiku",
      "max_context": 200000,
      "min_context": 50000
    },
    "tester": {
      "current_tier": "sonnet",
      "current_context": 100000,
      "upgrade_tier": "opus",
      "downgrade_tier": "haiku",
      "max_context": 150000,
      "min_context": 50000
    }
  },
  "model_tiers": {
    "opus": { "cost": 3, "quality": 10 },
    "sonnet": { "cost": 2, "quality": 7 },
    "haiku": { "cost": 1, "quality": 5 }
  }
}
```

### 2. Create Enforcement Engine

**File**: `.claude/lib/enforcement-engine.cjs`

**Functions**:
```javascript
const fs = require('fs');
const path = require('path');

/**
 * Load agent resource configuration
 */
function loadResourceConfig() {
  const configPath = '.claude/config/agent-resources.json';
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

/**
 * Save updated resource configuration
 */
function saveResourceConfig(config) {
  const configPath = '.claude/config/agent-resources.json';
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}

/**
 * Execute reward actions
 */
function executeReward(agentName, config) {
  const agent = config.agents[agentName];
  const actions = [];

  // Upgrade model tier if possible
  if (agent.upgrade_tier) {
    actions.push({
      type: 'model_upgrade',
      from: agent.current_tier,
      to: agent.upgrade_tier
    });
    agent.current_tier = agent.upgrade_tier;
  }

  // Increase context window by 20%
  const newContext = Math.min(
    Math.floor(agent.current_context * 1.2),
    agent.max_context
  );
  if (newContext > agent.current_context) {
    actions.push({
      type: 'context_increase',
      from: agent.current_context,
      to: newContext
    });
    agent.current_context = newContext;
  }

  return { agent, actions };
}

/**
 * Execute penalty actions
 */
function executePenalty(agentName, config) {
  const agent = config.agents[agentName];
  const actions = [];

  // Downgrade model tier if possible
  if (agent.downgrade_tier) {
    actions.push({
      type: 'model_downgrade',
      from: agent.current_tier,
      to: agent.downgrade_tier
    });
    agent.current_tier = agent.downgrade_tier;
  }

  // Reduce context window by 30%
  const newContext = Math.max(
    Math.floor(agent.current_context * 0.7),
    agent.min_context
  );
  if (newContext < agent.current_context) {
    actions.push({
      type: 'context_reduction',
      from: agent.current_context,
      to: newContext
    });
    agent.current_context = newContext;
  }

  // Flag for prompt restructuring
  actions.push({
    type: 'prompt_review_required',
    reason: 'Low efficiency score requires system prompt optimization'
  });

  return { agent, actions };
}

/**
 * Execute warning actions
 */
function executeWarning(agentName, config) {
  const actions = [{
    type: 'monitoring_enabled',
    reason: 'Below-average performance requires close monitoring'
  }];

  return { agent: config.agents[agentName], actions };
}

/**
 * Main enforcement function
 */
function enforceJudgment(agentName, judgmentCategory) {
  const config = loadResourceConfig();
  let result;

  switch (judgmentCategory) {
    case 'Reward':
      result = executeReward(agentName, config);
      break;
    case 'Penalty':
      result = executePenalty(agentName, config);
      break;
    case 'Warning':
      result = executeWarning(agentName, config);
      break;
    case 'No Action':
      result = {
        agent: config.agents[agentName],
        actions: [{ type: 'no_change', reason: 'Acceptable performance' }]
      };
      break;
    default:
      throw new Error(`Unknown judgment: ${judgmentCategory}`);
  }

  // Save updated config (for Reward/Penalty)
  if (judgmentCategory !== 'No Action' && judgmentCategory !== 'Warning') {
    config.agents[agentName] = result.agent;
    saveResourceConfig(config);
  }

  return result;
}

module.exports = {
  enforceJudgment,
  executeReward,
  executePenalty,
  executeWarning,
  loadResourceConfig,
  saveResourceConfig
};
```

### 3. Create Judgment Enforcer Hook

**File**: `.claude/hooks/judgment-enforcer.cjs`

**Purpose**: Automatically enforce judgment after Accountant report

**Logic**:
```javascript
#!/usr/bin/env node
const fs = require('fs');
const { enforceJudgment } = require('../lib/enforcement-engine.cjs');

/**
 * PostAccountantReport Hook: Enforce judgment
 */
async function main() {
  const input = JSON.parse(fs.readFileSync(0, 'utf-8'));

  // Only enforce for governance-enabled tasks
  if (!input.metadata?.governance_enabled) {
    console.log(JSON.stringify({ continue: true }));
    return;
  }

  const taskId = input.metadata.task_id;
  const auditFile = `plans/reports/governance-audit-${taskId}.md`;

  // Read audit report for judgment
  const auditContent = fs.readFileSync(auditFile, 'utf-8');
  const judgmentMatch = auditContent.match(/\*\*Category\*\*: (\w+)/);

  if (!judgmentMatch) {
    console.log(JSON.stringify({
      continue: false,
      error: 'Cannot find judgment category in audit report'
    }));
    return;
  }

  const judgment = judgmentMatch[1];
  const agentName = input.metadata.agent_name;

  // Execute enforcement
  const result = enforceJudgment(agentName, judgment);

  // Log enforcement actions
  const enforcementLog = {
    task_id: taskId,
    agent: agentName,
    judgment: judgment,
    actions: result.actions,
    timestamp: new Date().toISOString(),
    new_config: result.agent
  };

  fs.writeFileSync(
    `plans/reports/enforcement-${taskId}.json`,
    JSON.stringify(enforcementLog, null, 2)
  );

  // Inject enforcement result into context
  console.log(JSON.stringify({
    continue: true,
    inject: {
      enforcement_actions: result.actions,
      enforcement_judgment: judgment
    }
  }));
}

main();
```

### 4. Update Director Agent

**File**: `.claude/agents/director.md` (add enforcement step)

**Add to Step 9**:
```markdown
### Step 9: Enforce Judgment

Read enforcement log: `plans/reports/enforcement-{task_id}.json`

Display enforcement summary:
```markdown
## ⚖️ Judgment Enforcement

**Agent**: {agent_name}
**Judgment**: {category}

**Actions Taken**:
{{#each actions}}
- [{type}] {description}
{{/each}}

**Updated Configuration**:
- Model Tier: {new_tier}
- Context Window: {new_context}

**Enforcement Log**: plans/reports/enforcement-{task_id}.json
```

Acknowledge completion:
✅ Judgment enforced
✅ Resources updated
✅ Audit trail complete
```

### 5. Create Enforcement Report Template

**Template**: Added to governance audit report

```markdown
---

## Enforcement Actions

**Executed**: {{enforcement_timestamp}}

| Action Type | Details | Impact |
|-------------|---------|--------|
{{#each enforcement_actions}}
| {{type}} | {{description}} | {{impact}} |
{{/each}}

**Updated Agent Configuration**:
```json
{
  "model_tier": "{{new_tier}}",
  "context_window": {{new_context}},
  "status": "{{status}}"
}
```

**Reversibility**: {{#if reversible}}Yes - Changes can be undone{{else}}No{{/if}}
```

## Todo List

- [ ] Create agent-resources.json config
- [ ] Create enforcement-engine.cjs module
- [ ] Implement executeReward function
- [ ] Implement executePenalty function
- [ ] Implement executeWarning function
- [ ] Create judgment-enforcer.cjs hook
- [ ] Update director.md with enforcement step
- [ ] Test reward execution
- [ ] Test penalty execution
- [ ] Test reversibility
- [ ] Document enforcement actions

## Success Criteria

**Definition of Done**:
1. Reward actions execute correctly (upgrade model, increase context)
2. Penalty actions execute correctly (downgrade model, reduce context)
3. Warning actions flag for monitoring
4. Resource config updated automatically
5. Enforcement logged with full audit trail
6. Director displays enforcement summary
7. Actions are reversible

**Validation Methods**:
```bash
# Test enforcement workflow
# 1. Create task with high E score (≥80)
# 2. Verify reward actions executed
# 3. Check resource config updated
# 4. Create task with low E score (<20)
# 5. Verify penalty actions executed
# 6. Verify enforcement logged
```

## Risk Assessment

**Potential Issues**:
- Over-aggressive penalties demotivate agents → Mitigation: Start lenient, adjust gradually
- Resource config corruption → Mitigation: Backup before modifications
- Irreversible penalties → Mitigation: Keep change history

**Mitigation Strategies**:
- Daily resource config backups
- Undo mechanism for recent penalties
- Manual override for Director

## Security Considerations

- Resource config protected (only Director can modify)
- Enforcement logged for accountability
- No cascading penalties (one enforcement per task)

## Next Steps

1. Implement all components
2. Test end-to-end enforcement
3. Proceed to Phase 07: Integration testing
