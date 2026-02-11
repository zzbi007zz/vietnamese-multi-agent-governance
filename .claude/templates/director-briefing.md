# Director Briefing

**Generated:** {timestamp}
**Task:** {task_description}
**Briefing ID:** {briefing_id}

## Task Classification

**Complexity Factor (CF):** {complexity_factor}

**Rationale:** {cf_rationale}

**Token Budget:** {token_budget} tokens (CF × 100 × 10)

## Penalty Framework

| E Score Range | Judgment | Action |
|---------------|----------|--------|
| E ≥ 80 | Excellent | Reward: Model upgrade, context expansion |
| 50 ≤ E < 80 | Good | No action required |
| 20 ≤ E < 50 | Poor | Warning: Monitor next 2 tasks |
| E < 20 | Critical | Penalty: Reduce context 20%, review required |
| E = 0 | Failed | Mandatory rework (Quality < 5) |

## Success Criteria

**Minimum Quality:** 5/10 (below this → automatic failure)

**Target E Score:** ≥ 50 (Good performance)

**Quality Target:** ≥ 7/10 for efficient E score

## Delegated Agents

{delegated_agents}

## Briefing Lock

**Status:** LOCKED at {lock_timestamp}

**Immutability:** This briefing is final and cannot be modified during task execution.

All rules are publicly visible to agents before work begins.

---

**Briefing Path:** `{briefing_path}`
**Audit Trail:** All decisions recorded for governance transparency
