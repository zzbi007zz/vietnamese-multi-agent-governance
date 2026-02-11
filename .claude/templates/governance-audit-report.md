# Governance Audit Report

**Generated:** {timestamp}
**Task ID:** {task_id}
**Agent:** {agent_name}

## Task Metadata

| Field | Value |
|-------|-------|
| **Task Description** | {task_description} |
| **Complexity Factor (CF)** | {complexity_factor} |
| **Declared Budget** | {token_budget} tokens |
| **Penalty Framework** | {penalty_framework} |
| **Briefing Path** | {briefing_path} |

## Execution Metrics

### Token Consumption

| Metric | Value |
|--------|-------|
| Baseline Tokens | {start_tokens} |
| Final Tokens | {end_tokens} |
| **Task Delta** | **{token_delta}** |
| CF Allowance | {cf_allowance} tokens |
| Efficiency | {token_efficiency}% |

### Quality Evaluation

**QC Score:** {quality_score}/10

| Dimension | Score | Weight | Weighted | Notes |
|-----------|-------|--------|----------|-------|
| Correctness | {correctness}/10 | 30% | {correctness_weighted} | {correctness_notes} |
| Completeness | {completeness}/10 | 25% | {completeness_weighted} | {completeness_notes} |
| Code Quality | {code_quality}/10 | 20% | {code_quality_weighted} | {code_quality_notes} |
| Performance | {performance}/10 | 15% | {performance_weighted} | {performance_notes} |
| Security | {security}/10 | 10% | {security_weighted} | {security_notes} |

**QC Report:** {qc_report_path}

## Efficiency Calculation

```
E = (Quality × 10) - (TokenUsed / (CF × 100))
E = ({quality_score} × 10) - ({token_delta} / ({complexity_factor} × 100))
E = {quality_term} - {token_penalty}
E = {efficiency_index}
```

## Judgment

**Category:** {judgment_category}

**Rationale:**
{judgment_rationale}

**Recommended Action:**
{recommended_action}

## Accountability Table

| Agent | CF | Quality | Tokens | E Score | Result |
|-------|-----|---------|--------|---------|--------|
| {agent_name} | {complexity_factor} | {quality_score}/10 | {token_delta} | {efficiency_index} | {judgment_category} |

## Enforcement Actions

{enforcement_actions}

## Trend Analysis

### Historical Comparison

| Date | Task | CF | Quality | Tokens | E Score | Judgment |
|------|------|-----|---------|--------|---------|----------|
{historical_tasks}

### Performance Trend

{trend_analysis}

## Recommendations

### For Director
- {director_recommendation}

### For {agent_name}
- {agent_recommendation}

### For Next Task
- {optimization_strategies}

## Audit Trail

- **Token Metrics Captured:** {token_capture_time}
- **QC Evaluation Completed:** {qc_completion_time}
- **E Calculation Performed:** {calculation_time}
- **Report Generated:** {report_generation_time}
- **Accountant Agent:** accountant (model: haiku)

---

**Report Path:** `{report_path}`
**Briefing Path:** `{briefing_path}`
**QC Report Path:** `{qc_report_path}`
**Token Metrics Path:** `{token_metrics_path}`
