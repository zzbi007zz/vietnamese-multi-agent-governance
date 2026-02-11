#!/usr/bin/env node
/**
 * Audit Report Generator
 *
 * Generates governance audit reports for Vietnamese Multi-Agent Orchestration System.
 * Combines token metrics, quality scores, and efficiency calculations into formatted reports.
 *
 * Used by: Accountant agent
 */

const fs = require("fs");
const path = require("path");
const {
	calculateEfficiencyIndex,
	determineJudgment,
	getRecommendedAction,
	formatEfficiencyCalculation,
	readTokenMetrics
} = require("./token-calculator.cjs");

/**
 * Read governance audit report template
 * @param {string} templatePath - Path to template file
 * @returns {string} Template content
 */
function readTemplate(templatePath = "./.claude/templates/governance-audit-report.md") {
	try {
		return fs.readFileSync(templatePath, "utf-8");
	} catch (error) {
		// Fallback to inline template if file not found
		return getDefaultTemplate();
	}
}

/**
 * Default template if file not found
 * @returns {string} Basic template
 */
function getDefaultTemplate() {
	return `# Governance Audit Report

**Generated:** {timestamp}
**Task ID:** {task_id}

## Metrics
- Quality: {quality_score}/10
- Tokens: {token_delta}
- CF: {complexity_factor}
- E Score: {efficiency_index}

## Judgment: {judgment_category}

{judgment_rationale}
`;
}

/**
 * Replace template variables with actual values
 * @param {string} template - Template string
 * @param {Object} data - Data object with values
 * @returns {string} Populated template
 */
function populateTemplate(template, data) {
	let result = template;

	// Replace all {variable} placeholders
	for (const [key, value] of Object.entries(data)) {
		const placeholder = new RegExp(`\\{${key}\\}`, "g");
		result = result.replace(placeholder, value || "N/A");
	}

	return result;
}

/**
 * Generate judgment rationale based on E score and metrics
 * @param {number} efficiencyIndex - E score
 * @param {number} quality - Quality score
 * @param {number} tokens - Token delta
 * @param {number} cf - Complexity factor
 * @returns {string} Rationale text
 */
function generateJudgmentRationale(efficiencyIndex, quality, tokens, cf) {
	const judgment = determineJudgment(efficiencyIndex);
	const expectedTokens = (quality * 10 - 50) * cf * 100; // Target: E=50
	const tokenEfficiency = expectedTokens > 0 ? ((expectedTokens / tokens) * 100).toFixed(1) : "N/A";

	if (judgment === "Failed") {
		return `Quality score (${quality}/10) is below the minimum threshold of 5. Task automatically failed regardless of token efficiency. Mandatory rework required before proceeding.`;
	}

	if (judgment === "Excellent") {
		return `Outstanding performance! Quality score of ${quality}/10 combined with efficient token usage (${tokens} tokens for CF=${cf}) resulted in E=${efficiencyIndex.toFixed(2)}. This demonstrates both high-quality output and resource optimization.`;
	}

	if (judgment === "Good") {
		return `Acceptable performance. Quality score of ${quality}/10 with ${tokens} tokens consumed for CF=${cf}. Token efficiency at ${tokenEfficiency}% of ideal. No immediate action required.`;
	}

	if (judgment === "Poor") {
		const issue = tokens > expectedTokens
			? `token usage (${tokens} vs expected ~${Math.floor(expectedTokens)})`
			: `quality score (${quality}/10 vs target ≥7)`;
		return `Below-target performance. Primary concern: ${issue}. E score of ${efficiencyIndex.toFixed(2)} indicates room for improvement. Monitor next task closely.`;
	}

	// Critical
	const overBudget = ((tokens / (cf * 100)) - (quality * 10)).toFixed(0);
	return `Critical performance issues. Token consumption (${tokens}) significantly exceeds budget for CF=${cf} with quality=${quality}/10. Over budget by ~${overBudget} penalty points. Immediate intervention required.`;
}

/**
 * Generate optimization strategies based on judgment
 * @param {string} judgment - Judgment category
 * @param {number} quality - Quality score
 * @param {number} tokens - Token delta
 * @param {number} cf - Complexity factor
 * @returns {string} Strategies text
 */
function generateOptimizationStrategies(judgment, quality, tokens, cf) {
	const budgetTokens = cf * 100 * 10; // Max tokens for perfect quality
	const actualUsage = (tokens / budgetTokens * 100).toFixed(1);

	const strategies = [];

	if (judgment === "Failed") {
		strategies.push("Focus on meeting quality requirements before optimizing tokens");
		strategies.push("Review QC feedback to understand quality gaps");
		strategies.push("Consider breaking down complex tasks into smaller phases");
		return strategies.join("\n- ");
	}

	if (quality < 8) {
		strategies.push("Improve code quality through better testing and review");
		strategies.push("Address QC feedback systematically");
	}

	if (tokens > budgetTokens * 0.7) {
		strategies.push("Optimize token consumption (currently at " + actualUsage + "% of budget)");
		strategies.push("Reuse existing code instead of generating from scratch");
		strategies.push("Use more efficient model (Haiku) for simple subtasks");
	}

	if (cf < 5 && tokens > 20000) {
		strategies.push("Task may be more complex than CF suggests - discuss CF calibration");
	}

	if (strategies.length === 0) {
		strategies.push("Maintain current approach - performance is satisfactory");
	}

	return strategies.join("\n- ");
}

/**
 * Generate complete audit report data
 * @param {Object} params - Report parameters
 * @returns {Object} Complete report data
 */
function generateReportData(params) {
	const {
		taskId,
		agentName,
		taskDescription,
		complexityFactor,
		tokenDelta,
		qualityScore,
		qcReportPath,
		tokenMetricsPath,
		briefingPath,
		qualityBreakdown = {},
		startTokens = 0,
		endTokens = 0
	} = params;

	// Calculate efficiency
	const efficiencyIndex = calculateEfficiencyIndex(qualityScore, tokenDelta, complexityFactor);
	const judgment = determineJudgment(efficiencyIndex);
	const recommendedAction = getRecommendedAction(judgment);

	// Calculations
	const qualityTerm = qualityScore * 10;
	const tokenPenalty = tokenDelta / (complexityFactor * 100);
	const cfAllowance = complexityFactor * 100 * 10; // Max tokens for perfect quality
	const tokenEfficiency = cfAllowance > 0 ? ((cfAllowance / tokenDelta) * 100).toFixed(1) : "N/A";
	const tokenBudget = (complexityFactor * 100 * qualityScore).toFixed(0);

	// Timestamp
	const timestamp = new Date().toISOString();
	const reportPath = `plans/reports/governance-audit-${taskId}.md`;

	// Generate text sections
	const judgmentRationale = generateJudgmentRationale(efficiencyIndex, qualityScore, tokenDelta, complexityFactor);
	const optimizationStrategies = generateOptimizationStrategies(judgment, qualityScore, tokenDelta, complexityFactor);

	// Enforcement actions
	let enforcementActions = "No enforcement actions required.";
	if (judgment === "Excellent") {
		enforcementActions = "✅ **Reward Approved**: Model upgrade path available, context window expansion authorized.";
	} else if (judgment === "Critical" || judgment === "Failed") {
		enforcementActions = "⚠️ **Penalty Enforced**: Context window reduced by 20%, mandatory review required for next task.";
	} else if (judgment === "Poor") {
		enforcementActions = "⚠️ **Warning Issued**: Performance monitoring enabled, next 2 tasks under observation.";
	}

	// Trend placeholder
	const trendAnalysis = "Insufficient historical data for trend analysis. This is task #1 in governance tracking.";
	const historicalTasks = "| (No previous tasks) | - | - | - | - | - | - |";

	// Recommendations
	const directorRecommendation = judgment === "Excellent"
		? "Approve reward enforcement and consider this agent for complex tasks"
		: judgment === "Good"
		? "No action required, agent performance is acceptable"
		: "Monitor next task closely, consider CF recalibration if pattern continues";

	const agentRecommendation = judgment === "Excellent"
		? "Excellent work! Maintain current approach and share best practices"
		: judgment === "Failed"
		? "Review QC feedback and rework implementation to meet quality threshold"
		: "Review optimization strategies below to improve efficiency score";

	return {
		// Metadata
		timestamp,
		task_id: taskId,
		agent_name: agentName,
		task_description: taskDescription || "No description provided",

		// Task metadata
		complexity_factor: complexityFactor,
		token_budget: tokenBudget,
		penalty_framework: "Standard framework (E≥80: Reward, E<20: Penalty)",
		briefing_path: briefingPath || "Not available",

		// Token consumption
		start_tokens: startTokens,
		end_tokens: endTokens,
		token_delta: tokenDelta,
		cf_allowance: cfAllowance,
		token_efficiency: tokenEfficiency,

		// Quality evaluation
		quality_score: qualityScore,
		correctness: qualityBreakdown.correctness || "N/A",
		completeness: qualityBreakdown.completeness || "N/A",
		code_quality: qualityBreakdown.codeQuality || "N/A",
		performance: qualityBreakdown.performance || "N/A",
		security: qualityBreakdown.security || "N/A",
		correctness_weighted: "N/A",
		completeness_weighted: "N/A",
		code_quality_weighted: "N/A",
		performance_weighted: "N/A",
		security_weighted: "N/A",
		correctness_notes: "See QC report",
		completeness_notes: "See QC report",
		code_quality_notes: "See QC report",
		performance_notes: "See QC report",
		security_notes: "See QC report",
		qc_report_path: qcReportPath || "Not available",

		// Efficiency calculation
		quality_term: qualityTerm,
		token_penalty: tokenPenalty.toFixed(2),
		efficiency_index: efficiencyIndex.toFixed(2),

		// Judgment
		judgment_category: judgment,
		judgment_rationale: judgmentRationale,
		recommended_action: recommendedAction,

		// Enforcement
		enforcement_actions: enforcementActions,

		// Trend
		historical_tasks: historicalTasks,
		trend_analysis: trendAnalysis,

		// Recommendations
		director_recommendation: directorRecommendation,
		agent_recommendation: agentRecommendation,
		optimization_strategies: optimizationStrategies,

		// Audit trail
		token_capture_time: timestamp,
		qc_completion_time: timestamp,
		calculation_time: timestamp,
		report_generation_time: timestamp,

		// Paths
		report_path: reportPath,
		token_metrics_path: tokenMetricsPath || "Not available"
	};
}

/**
 * Generate and save audit report
 * @param {Object} params - Report parameters
 * @param {string} reportsPath - Path to reports directory
 * @returns {string} Path to generated report
 */
function generateAuditReport(params, reportsPath = "./plans/reports") {
	// Generate report data
	const data = generateReportData(params);

	// Read template
	const template = readTemplate();

	// Populate template
	const report = populateTemplate(template, data);

	// Ensure reports directory exists
	if (!fs.existsSync(reportsPath)) {
		fs.mkdirSync(reportsPath, { recursive: true });
	}

	// Write report
	const reportPath = path.join(reportsPath, `governance-audit-${params.taskId}.md`);
	fs.writeFileSync(reportPath, report);

	return reportPath;
}

// Export functions
module.exports = {
	readTemplate,
	populateTemplate,
	generateJudgmentRationale,
	generateOptimizationStrategies,
	generateReportData,
	generateAuditReport
};
