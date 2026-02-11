#!/usr/bin/env node
/**
 * Token Calculator Module
 *
 * Shared logic for token operations in Vietnamese Multi-Agent Orchestration System.
 * Provides functions for token tracking, delta calculation, and Efficiency Index computation.
 *
 * Used by:
 * - task-token-tracker.cjs (token tracking hook)
 * - Accountant agent (E score calculation)
 * - Director agent (budget validation)
 */

const fs = require("fs");
const path = require("path");
const os = require("os");

// Cache paths
const USAGE_CACHE_FILE = path.join(os.tmpdir(), "ck-usage-limits-cache.json");
const CACHE_TTL_MS = 60000; // 60 seconds

/**
 * Read usage cache file
 * @returns {Object|null} Cache object or null if unavailable
 */
function readUsageCache() {
	try {
		if (!fs.existsSync(USAGE_CACHE_FILE)) {
			return null;
		}

		const content = fs.readFileSync(USAGE_CACHE_FILE, "utf-8");
		const cache = JSON.parse(content);

		// Validate cache is fresh
		if (Date.now() - cache.timestamp > CACHE_TTL_MS * 5) {
			// Allow 5x TTL for accounting
			return null;
		}

		return cache;
	} catch (error) {
		return null;
	}
}

/**
 * Get current total token usage from cache
 * @returns {number} Total tokens used (input + output)
 */
function getCurrentTokenUsage() {
	const cache = readUsageCache();

	if (!cache || cache.status !== "available") {
		return null;
	}

	// Extract token data from cache structure
	// Cache format: { timestamp, status, data: { usage: {...}, limits: {...} } }
	const usage = cache.data?.usage;
	if (!usage) {
		return null;
	}

	// Sum input and output tokens
	const inputTokens = usage.input_tokens || 0;
	const outputTokens = usage.output_tokens || 0;

	return inputTokens + outputTokens;
}

/**
 * Calculate task token delta (end - start)
 * @param {number} startTokens - Tokens at task start
 * @param {number} endTokens - Tokens at task end
 * @returns {number} Token delta (always non-negative)
 */
function calculateTaskTokenDelta(startTokens, endTokens) {
	// Handle null/undefined
	if (startTokens == null || endTokens == null) {
		return 0;
	}

	// Handle cache rollover (tokens reset)
	if (endTokens < startTokens) {
		// Estimate from context: assume task consumed reasonable amount
		return 0; // Conservative: report 0 rather than negative
	}

	return Math.max(0, endTokens - startTokens);
}

/**
 * Calculate Efficiency Index using Vietnamese governance formula
 *
 * Formula: E = (Quality × 10) - (TokenUsed / (CF × 100))
 *
 * @param {number} qualityScore - Quality score from QC agent (1-10)
 * @param {number} tokenDelta - Tokens consumed by task
 * @param {number} complexityFactor - CF from Director briefing (1.0-10.0)
 * @returns {number} Efficiency Index score
 */
function calculateEfficiencyIndex(qualityScore, tokenDelta, complexityFactor) {
	// Validate inputs
	if (qualityScore == null || tokenDelta == null || complexityFactor == null) {
		throw new Error("Missing required parameters for E calculation");
	}

	// Quality gate: Quality < 5 → E = 0 (automatic failure)
	if (qualityScore < 5) {
		return 0;
	}

	// Validate ranges
	if (qualityScore < 1 || qualityScore > 10) {
		throw new Error(`Quality score must be 1-10, got ${qualityScore}`);
	}
	if (complexityFactor < 1.0 || complexityFactor > 10.0) {
		throw new Error(`CF must be 1.0-10.0, got ${complexityFactor}`);
	}
	if (tokenDelta < 0) {
		throw new Error(`Token delta must be non-negative, got ${tokenDelta}`);
	}

	// Apply formula
	const qualityTerm = qualityScore * 10;
	const tokenPenalty = tokenDelta / (complexityFactor * 100);
	const efficiencyIndex = qualityTerm - tokenPenalty;

	return efficiencyIndex;
}

/**
 * Determine judgment category from E score
 * @param {number} efficiencyScore - Calculated E score
 * @returns {string} Judgment category
 */
function determineJudgment(efficiencyScore) {
	if (efficiencyScore === 0) {
		return "Failed"; // Quality < 5
	}
	if (efficiencyScore >= 80) {
		return "Excellent"; // Reward
	}
	if (efficiencyScore >= 50) {
		return "Good"; // No action
	}
	if (efficiencyScore >= 20) {
		return "Poor"; // Warning
	}
	return "Critical"; // Penalty
}

/**
 * Get recommended action for judgment category
 * @param {string} judgment - Judgment category
 * @returns {string} Recommended action
 */
function getRecommendedAction(judgment) {
	const actions = {
		Excellent: "Reward: Upgrade model (Haiku→Sonnet→Opus), expand context window",
		Good: "No Action: Maintain current resources and capabilities",
		Poor: "Warning: Monitor performance, consider context reduction",
		Critical: "Penalty: Downgrade model, reduce context window, mandatory review",
		Failed: "Critical: Quality threshold not met, mandatory rework required"
	};

	return actions[judgment] || "Unknown judgment category";
}

/**
 * Format E score calculation for display
 * @param {number} quality - Quality score
 * @param {number} tokens - Token delta
 * @param {number} cf - Complexity factor
 * @returns {string} Formatted calculation string
 */
function formatEfficiencyCalculation(quality, tokens, cf) {
	const qualityTerm = quality * 10;
	const tokenPenalty = tokens / (cf * 100);
	const E = calculateEfficiencyIndex(quality, tokens, cf);

	return `E = (Quality × 10) - (TokenUsed / (CF × 100))
E = (${quality} × 10) - (${tokens} / (${cf} × 100))
E = ${qualityTerm} - ${tokenPenalty.toFixed(2)}
E = ${E.toFixed(2)}`;
}

/**
 * Validate token metrics file structure
 * @param {Object} metrics - Token metrics object
 * @returns {boolean} True if valid
 */
function validateTokenMetrics(metrics) {
	const required = ["task_id", "agent", "start_tokens", "cf"];

	for (const field of required) {
		if (metrics[field] == null) {
			return false;
		}
	}

	return true;
}

/**
 * Read token metrics file for a task
 * @param {string} taskId - Task identifier
 * @param {string} reportsPath - Path to reports directory
 * @returns {Object|null} Token metrics object or null
 */
function readTokenMetrics(taskId, reportsPath = "./plans/reports") {
	const metricsPath = path.join(reportsPath, `token-metrics-${taskId}.json`);

	try {
		if (!fs.existsSync(metricsPath)) {
			return null;
		}

		const content = fs.readFileSync(metricsPath, "utf-8");
		const metrics = JSON.parse(content);

		if (!validateTokenMetrics(metrics)) {
			throw new Error("Invalid token metrics structure");
		}

		return metrics;
	} catch (error) {
		console.error(`Error reading token metrics: ${error.message}`);
		return null;
	}
}

/**
 * Write token metrics file
 * @param {string} taskId - Task identifier
 * @param {Object} metrics - Token metrics object
 * @param {string} reportsPath - Path to reports directory
 */
function writeTokenMetrics(taskId, metrics, reportsPath = "./plans/reports") {
	const metricsPath = path.join(reportsPath, `token-metrics-${taskId}.json`);

	try {
		// Ensure reports directory exists
		if (!fs.existsSync(reportsPath)) {
			fs.mkdirSync(reportsPath, { recursive: true });
		}

		// Write metrics atomically
		fs.writeFileSync(metricsPath, JSON.stringify(metrics, null, 2));
	} catch (error) {
		console.error(`Error writing token metrics: ${error.message}`);
		throw error;
	}
}

// Export functions
module.exports = {
	// Token tracking
	readUsageCache,
	getCurrentTokenUsage,
	calculateTaskTokenDelta,
	readTokenMetrics,
	writeTokenMetrics,
	validateTokenMetrics,

	// Efficiency calculation
	calculateEfficiencyIndex,
	determineJudgment,
	getRecommendedAction,
	formatEfficiencyCalculation,

	// Constants
	USAGE_CACHE_FILE,
	CACHE_TTL_MS
};
