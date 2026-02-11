# Phase 01: Research Existing Framework

## Context Links

- Framework: `/Users/february10/Documents/agents/.claude/`
- Token tracking: `.claude/hooks/usage-context-awareness.cjs`
- Agent configs: `.claude/agents/*.md` (17 files)
- Orchestration: `.claude/rules/orchestration-protocol.md`

## Overview

**Priority**: P1 (Critical foundation)
**Status**: Pending
**Effort**: 2h

Deep analysis of existing ClaudeKit Engineer v2.10.1 to identify reusable components for Vietnamese Multi-Agent Orchestration System.

## Key Insights (from Observations #479-#527)

**Existing Infrastructure**:
- 17 specialized agents (planner, researcher, tester, code-reviewer, debugger, etc.)
- 52 hooks for lifecycle management
- Token tracking via usage-context-awareness.cjs (OAuth API, 60s cache)
- Multi-agent orchestration (sequential chaining, parallel execution)
- Quality evaluation in code-reviewer agent

**Gap Analysis**:
- ✅ Token metrics: Already tracked
- ✅ Quality scoring: Exists in code-reviewer
- ✅ Agent coordination: Proven patterns
- ❌ Efficiency Index calculation: Missing
- ❌ Reward/penalty economics: Missing
- ❌ CF declaration protocol: Missing
- ❌ Transparent briefing: Missing

## Requirements

### Functional Requirements

1. **FR-01**: Document token tracking architecture
   - How usage-context-awareness.cjs fetches/caches data
   - Integration points with Anthropic OAuth API
   - Current token visibility in agents

2. **FR-02**: Analyze quality evaluation patterns
   - code-reviewer.md scoring methodology
   - Quality dimensions currently tracked
   - Pass/fail thresholds

3. **FR-03**: Map agent orchestration workflows
   - Task tool delegation patterns
   - Sequential vs parallel execution rules
   - Context passing between agents

4. **FR-04**: Identify extension points
   - Where to inject Director coordination
   - How to add QC checkpoint
   - Where Accountant hooks into workflow

### Non-Functional Requirements

- **NFR-01**: Research must complete in ≤2h
- **NFR-02**: Output saved to `research/` folder
- **NFR-03**: Token-efficient (use parallel researchers)

## Architecture

**Research Strategy**: Spawn 3 parallel researcher agents

```
┌─────────────────────────────────────────────┐
│         Planner (Coordinator)               │
└──────────┬──────────────┬──────────────┬───┘
           │              │              │
    ┌──────▼──────┐ ┌─────▼──────┐ ┌────▼──────┐
    │ Researcher  │ │ Researcher │ │ Researcher│
    │   (R1)      │ │   (R2)     │ │   (R3)    │
    │ Token       │ │ Quality    │ │ Agent     │
    │ Tracking    │ │ Evaluation │ │ Orchestr. │
    └─────────────┘ └────────────┘ └───────────┘
```

## Related Code Files

**To Read**:
- `.claude/hooks/usage-context-awareness.cjs` (token tracking)
- `.claude/agents/code-reviewer.md` (quality patterns)
- `.claude/rules/orchestration-protocol.md` (coordination)
- `.claude/hooks/subagent-init.cjs` (context injection)
- `.claude/agents/planner.md` (planning patterns)

## Implementation Steps

### 1. Spawn Researcher R1: Token Tracking Analysis

**Task**: Analyze token tracking infrastructure

**Prompt**:
```
Analyze token tracking system in ClaudeKit Engineer v2.10.1.

Focus areas:
1. How usage-context-awareness.cjs fetches token data
2. Cache mechanism (USAGE_CACHE_FILE, TTL)
3. Integration with Anthropic OAuth API
4. Current visibility: Which agents see token data?
5. Extension points: Where to add Accountant hooks?

Output: Markdown report to research/r1-token-tracking-analysis.md

Work context: /Users/february10/Documents/agents
Reports: /Users/february10/Documents/agents/plans/reports/
Plans: /Users/february10/Documents/agents/plans/
```

### 2. Spawn Researcher R2: Quality Evaluation Analysis

**Task**: Document quality scoring patterns

**Prompt**:
```
Analyze quality evaluation system in ClaudeKit Engineer v2.10.1.

Focus areas:
1. code-reviewer.md scoring methodology
2. Quality dimensions (readability, performance, security, etc.)
3. Current pass/fail thresholds
4. How quality gates block bad outputs
5. Extension points: How to add QC agent coordination?

Output: Markdown report to research/r2-quality-evaluation-analysis.md

Work context: /Users/february10/Documents/agents
Reports: /Users/february10/Documents/agents/plans/reports/
Plans: /Users/february10/Documents/agents/plans/
```

### 3. Spawn Researcher R3: Orchestration Analysis

**Task**: Map agent coordination patterns

**Prompt**:
```
Analyze multi-agent orchestration in ClaudeKit Engineer v2.10.1.

Focus areas:
1. Task tool delegation patterns (sequential vs parallel)
2. Context passing via subagent-init.cjs
3. How planner.md coordinates agents
4. Workflow hooks (session-init, subagent-init)
5. Extension points: Where to inject Director briefing protocol?

Output: Markdown report to research/r3-orchestration-analysis.md

Work context: /Users/february10/Documents/agents
Reports: /Users/february10/Documents/agents/plans/reports/
Plans: /Users/february10/Documents/agents/plans/
```

### 4. Synthesize Research Findings

After all 3 researchers complete:
- Read all 3 reports
- Create synthesis document: `research/synthesis-framework-analysis.md`
- Extract reusable components
- Identify gaps requiring new implementation
- Feed findings into Phase 02 architecture design

## Todo List

- [ ] Spawn Researcher R1 (token tracking)
- [ ] Spawn Researcher R2 (quality evaluation)
- [ ] Spawn Researcher R3 (orchestration)
- [ ] Wait for all 3 reports
- [ ] Synthesize findings
- [ ] Document reusable components
- [ ] Document implementation gaps
- [ ] Feed into Phase 02

## Success Criteria

**Definition of Done**:
1. 3 research reports in `research/` folder
2. Synthesis document created
3. Clear mapping: Existing → Vietnamese system roles
   - Token tracking → Accountant
   - Quality evaluation → QC
   - Orchestration → Director
4. Extension points documented
5. Ready to design architecture (Phase 02)

**Validation Methods**:
- Each report ≥500 words
- Synthesis includes code file paths
- Extension points have concrete hook locations

## Risk Assessment

**Potential Issues**:
- Researchers miss critical integration points → Mitigation: Explicit focus areas in prompts
- Token usage exceeds budget → Mitigation: Parallel execution (not sequential)
- Findings contradict observations → Mitigation: Cross-check with claude-mem context

## Security Considerations

- Token data may contain sensitive API info → Use privacy-block.cjs
- No new security risks (research only)

## Next Steps

1. Execute researcher spawning (parallel)
2. Monitor completion via Todo list
3. Synthesize findings
4. Proceed to Phase 02: Architecture design
