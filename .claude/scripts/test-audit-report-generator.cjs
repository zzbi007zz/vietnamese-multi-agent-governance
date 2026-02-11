#!/usr/bin/env node
/**
 * Audit Report Generator Test Suite
 *
 * Tests audit report generation with various scenarios
 */

const fs = require("fs");
const path = require("path");
const {
	generateReportData,
	generateAuditReport,
	generateJudgmentRationale,
	generateOptimizationStrategies
} = require("../hooks/lib/audit-report-generator.cjs");

// ANSI colors
const colors = {
	green: "\x1b[32m",
	red: "\x1b[31m",
	blue: "\x1b[34m",
	yellow: "\x1b[33m",
	reset: "\x1b[0m"
};

function log(msg, color = "reset") {
	console.log(`${colors[color]}${msg}${colors.reset}`);
}

function assert(condition, message) {
	if (condition) {
		log(`✓ ${message}`, "green");
		return true;
	} else {
		log(`✗ ${message}`, "red");
		return false;
	}
}

let passedTests = 0;
let totalTests = 0;

function test(name, fn) {
	totalTests++;
	log(`\nTest: ${name}`, "blue");
	try {
		const result = fn();
		if (result) {
			passedTests++;
		}
	} catch (error) {
		log(`✗ Error: ${error.message}`, "red");
	}
}

// Test 1: Excellent Performance Report
test("Generate Report - Excellent Performance", () => {
	const params = {
		taskId: "test-001",
		agentName: "fullstack-developer",
		taskDescription: "Implement user authentication",
		complexityFactor: 5.0,
		tokenDelta: 15000,
		qualityScore: 9,
		startTokens: 100000,
		endTokens: 115000
	};

	const data = generateReportData(params);

	const valid = data.judgment_category === "Excellent" &&
	              data.efficiency_index === "60.00" &&
	              data.task_id === "test-001";

	return assert(valid, "Excellent report generated correctly (E=60)");
});

// Test 2: Failed Quality Gate
test("Generate Report - Failed Quality Gate", () => {
	const params = {
		taskId: "test-002",
		agentName: "developer",
		taskDescription: "Bug fix",
		complexityFactor: 2.0,
		tokenDelta: 5000,
		qualityScore: 4 // Below threshold
	};

	const data = generateReportData(params);

	const valid = data.judgment_category === "Failed" &&
	              data.efficiency_index === "0.00" &&
	              data.judgment_rationale.includes("below the minimum threshold");

	return assert(valid, "Failed quality gate handled correctly (E=0)");
});

// Test 3: Critical Performance
test("Generate Report - Critical Performance", () => {
	const params = {
		taskId: "test-003",
		agentName: "developer",
		taskDescription: "Complex feature",
		complexityFactor: 7.5,
		tokenDelta: 75000,
		qualityScore: 8
	};

	const data = generateReportData(params);

	const valid = data.judgment_category === "Critical" &&
	              parseFloat(data.efficiency_index) < 20 &&
	              data.enforcement_actions.includes("Penalty");

	return assert(valid, "Critical performance detected (E=-20)");
});

// Test 4: Good Performance
test("Generate Report - Good Performance", () => {
	const params = {
		taskId: "test-004",
		agentName: "developer",
		taskDescription: "Simple task",
		complexityFactor: 2.0,
		tokenDelta: 5000,
		qualityScore: 8
	};

	const data = generateReportData(params);

	const valid = data.judgment_category === "Good" &&
	              parseFloat(data.efficiency_index) >= 50 &&
	              parseFloat(data.efficiency_index) < 80;

	return assert(valid, "Good performance recognized (50≤E<80)");
});

// Test 5: Judgment Rationale Generation
test("Judgment Rationale - Quality Content", () => {
	const rationale = generateJudgmentRationale(60, 9, 15000, 5.0);

	const valid = rationale.includes("Excellent") ||
	              rationale.includes("Good") ||
	              rationale.includes("Outstanding");

	return assert(valid, "Rationale contains appropriate judgment language");
});

// Test 6: Optimization Strategies
test("Optimization Strategies - Actionable", () => {
	const strategies = generateOptimizationStrategies("Poor", 6, 50000, 5.0);

	const valid = strategies.length > 0 &&
	              (strategies.includes("token") || strategies.includes("quality"));

	return assert(valid, "Strategies provide actionable recommendations");
});

// Test 7: File Generation
test("File Generation - Write and Read", () => {
	const params = {
		taskId: "test-file-001",
		agentName: "tester",
		taskDescription: "Test report generation",
		complexityFactor: 3.0,
		tokenDelta: 10000,
		qualityScore: 7
	};

	const tempDir = "./test-reports";
	if (!fs.existsSync(tempDir)) {
		fs.mkdirSync(tempDir, { recursive: true });
	}

	try {
		const reportPath = generateAuditReport(params, tempDir);
		const exists = fs.existsSync(reportPath);

		if (exists) {
			const content = fs.readFileSync(reportPath, "utf-8");
			const valid = content.includes("Governance Audit Report") &&
			              content.includes("test-file-001") &&
			              content.includes("E =");

			// Cleanup
			fs.unlinkSync(reportPath);
			fs.rmdirSync(tempDir);

			return assert(valid, "Report file created and contains expected content");
		}

		return assert(false, "Report file not created");
	} catch (error) {
		log(`File generation error: ${error.message}`, "red");
		return false;
	}
});

// Test 8: Template Population
test("Template Population - All Variables", () => {
	const params = {
		taskId: "test-vars",
		agentName: "agent",
		taskDescription: "test",
		complexityFactor: 5.0,
		tokenDelta: 10000,
		qualityScore: 8
	};

	const data = generateReportData(params);

	const requiredFields = [
		"task_id", "agent_name", "complexity_factor",
		"token_delta", "quality_score", "efficiency_index",
		"judgment_category", "judgment_rationale"
	];

	let allPresent = true;
	for (const field of requiredFields) {
		if (!data[field]) {
			log(`  Missing field: ${field}`, "red");
			allPresent = false;
		}
	}

	return assert(allPresent, "All required template variables populated");
});

// Test 9: Enforcement Actions
test("Enforcement Actions - Correct Mapping", () => {
	const testCases = [
		{ judgment: "Excellent", expected: "Reward" },
		{ judgment: "Good", expected: "No enforcement" },
		{ judgment: "Poor", expected: "Warning" },
		{ judgment: "Critical", expected: "Penalty" },
		{ judgment: "Failed", expected: "Penalty" }
	];

	let allCorrect = true;

	for (const tc of testCases) {
		const params = {
			taskId: `test-${tc.judgment}`,
			agentName: "agent",
			taskDescription: "test",
			complexityFactor: tc.judgment === "Excellent" ? 5.0 : 7.5,
			tokenDelta: tc.judgment === "Excellent" ? 15000 : 75000,
			qualityScore: tc.judgment === "Failed" ? 4 : 8
		};

		const data = generateReportData(params);

		if (!data.enforcement_actions.toLowerCase().includes(tc.expected.toLowerCase())) {
			log(`  ${tc.judgment}: Expected '${tc.expected}' not found`, "red");
			allCorrect = false;
		}
	}

	return assert(allCorrect, "Enforcement actions mapped correctly to judgments");
});

// Test 10: Real-World Scenario
test("Real-World Scenario - Authentication Feature", () => {
	const params = {
		taskId: "auth-feature-2026-02-09",
		agentName: "fullstack-developer",
		taskDescription: "Implement JWT authentication with refresh tokens",
		complexityFactor: 6.5,
		tokenDelta: 45000,
		qualityScore: 8,
		startTokens: 1200000,
		endTokens: 1245000,
		qcReportPath: "plans/reports/qc-report-auth-feature.md",
		tokenMetricsPath: "plans/reports/token-metrics-auth-feature.json",
		briefingPath: "plans/reports/director-briefing-auth-feature.md"
	};

	const data = generateReportData(params);

	const expectedE = (8 * 10) - (45000 / (6.5 * 100)); // 80 - 69.23 = 10.77
	const actualE = parseFloat(data.efficiency_index);

	const withinTolerance = Math.abs(actualE - 10.77) < 1;
	const correctJudgment = data.judgment_category === "Poor"; // E < 20

	return assert(
		withinTolerance && correctJudgment,
		`Real-world auth feature: E=${actualE} (expected ~10.77), Judgment=${data.judgment_category}`
	);
});

// Summary
log(`\n${"=".repeat(60)}`, "blue");
log(`Test Results: ${passedTests}/${totalTests} passed`,
    passedTests === totalTests ? "green" : "yellow");

if (passedTests === totalTests) {
	log("\n✓ All tests passed! Audit report generator is working correctly.", "green");
	process.exit(0);
} else {
	log(`\n✗ ${totalTests - passedTests} test(s) failed. Please review the implementation.`, "red");
	process.exit(1);
}
