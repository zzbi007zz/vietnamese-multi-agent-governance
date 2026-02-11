#!/usr/bin/env node
/**
 * Token Tracking Validation Script
 *
 * Tests the token-calculator module to ensure accuracy of:
 * - Token delta calculation
 * - Efficiency Index formula
 * - Judgment categorization
 */

const {
	getCurrentTokenUsage,
	calculateTaskTokenDelta,
	calculateEfficiencyIndex,
	determineJudgment,
	getRecommendedAction,
	formatEfficiencyCalculation
} = require("../hooks/lib/token-calculator.cjs");

// ANSI colors
const colors = {
	green: "\x1b[32m",
	red: "\x1b[31m",
	yellow: "\x1b[33m",
	blue: "\x1b[34m",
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

// Test suite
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

// Test 1: Token Delta Calculation
test("Token Delta Calculation - Normal Case", () => {
	const start = 1000;
	const end = 1500;
	const delta = calculateTaskTokenDelta(start, end);
	return assert(delta === 500, `Delta should be 500, got ${delta}`);
});

test("Token Delta Calculation - Negative (Cache Rollover)", () => {
	const start = 5000;
	const end = 1000; // Cache reset
	const delta = calculateTaskTokenDelta(start, end);
	return assert(delta === 0, `Delta should be 0 on rollover, got ${delta}`);
});

test("Token Delta Calculation - Zero Delta", () => {
	const start = 1000;
	const end = 1000;
	const delta = calculateTaskTokenDelta(start, end);
	return assert(delta === 0, `Delta should be 0, got ${delta}`);
});

// Test 2: Efficiency Index Formula
test("Efficiency Index - Good Performance", () => {
	// Simple task (CF=2), good quality (Q=8), low tokens (5k)
	// E = (8 × 10) - (5000 / (2 × 100)) = 80 - 25 = 55
	const E = calculateEfficiencyIndex(8, 5000, 2.0);
	return assert(Math.abs(E - 55) < 0.01, `E should be ~55, got ${E}`);
});

test("Efficiency Index - Inefficient Performance", () => {
	// Complex task (CF=7.5), good quality (Q=8), high tokens (75k)
	// E = (8 × 10) - (75000 / (7.5 × 100)) = 80 - 100 = -20
	const E = calculateEfficiencyIndex(8, 75000, 7.5);
	return assert(Math.abs(E - (-20)) < 0.01, `E should be ~-20, got ${E}`);
});

test("Efficiency Index - Quality Gate (Q < 5)", () => {
	// Quality below threshold → E = 0
	const E = calculateEfficiencyIndex(4, 10000, 5.0);
	return assert(E === 0, `E should be 0 when Quality < 5, got ${E}`);
});

test("Efficiency Index - Excellent Performance", () => {
	// Moderate task (CF=5), excellent quality (Q=9), low tokens (15k)
	// E = (9 × 10) - (15000 / (5 × 100)) = 90 - 30 = 60
	const E = calculateEfficiencyIndex(9, 15000, 5.0);
	return assert(Math.abs(E - 60) < 0.01, `E should be ~60, got ${E}`);
});

test("Efficiency Index - Boundary: Quality = 5", () => {
	// Minimum passing quality
	const E = calculateEfficiencyIndex(5, 10000, 5.0);
	const expected = (5 * 10) - (10000 / (5 * 100)); // 50 - 20 = 30
	return assert(Math.abs(E - expected) < 0.01, `E should be ~${expected}, got ${E}`);
});

// Test 3: Judgment Categorization
test("Judgment - Excellent (E ≥ 80)", () => {
	const judgment = determineJudgment(85);
	return assert(judgment === "Excellent", `Should be Excellent, got ${judgment}`);
});

test("Judgment - Good (50 ≤ E < 80)", () => {
	const judgment = determineJudgment(65);
	return assert(judgment === "Good", `Should be Good, got ${judgment}`);
});

test("Judgment - Poor (20 ≤ E < 50)", () => {
	const judgment = determineJudgment(35);
	return assert(judgment === "Poor", `Should be Poor, got ${judgment}`);
});

test("Judgment - Critical (E < 20)", () => {
	const judgment = determineJudgment(10);
	return assert(judgment === "Critical", `Should be Critical, got ${judgment}`);
});

test("Judgment - Failed (E = 0)", () => {
	const judgment = determineJudgment(0);
	return assert(judgment === "Failed", `Should be Failed, got ${judgment}`);
});

test("Judgment - Boundary E = 80", () => {
	const judgment = determineJudgment(80);
	return assert(judgment === "Excellent", `E=80 should be Excellent, got ${judgment}`);
});

test("Judgment - Boundary E = 50", () => {
	const judgment = determineJudgment(50);
	return assert(judgment === "Good", `E=50 should be Good, got ${judgment}`);
});

test("Judgment - Boundary E = 20", () => {
	const judgment = determineJudgment(20);
	return assert(judgment === "Poor", `E=20 should be Poor, got ${judgment}`);
});

// Test 4: Recommended Actions
test("Recommended Action - Excellent", () => {
	const action = getRecommendedAction("Excellent");
	return assert(action.includes("Reward"), `Should include Reward, got ${action}`);
});

test("Recommended Action - Good", () => {
	const action = getRecommendedAction("Good");
	return assert(action.includes("No Action"), `Should include No Action, got ${action}`);
});

test("Recommended Action - Critical", () => {
	const action = getRecommendedAction("Critical");
	return assert(action.includes("Penalty"), `Should include Penalty, got ${action}`);
});

test("Recommended Action - Failed", () => {
	const action = getRecommendedAction("Failed");
	return assert(action.includes("rework"), `Should include rework, got ${action}`);
});

// Test 5: Formula Formatting
test("Formula Formatting - Valid Output", () => {
	const formatted = formatEfficiencyCalculation(8, 5000, 2.0);
	const valid = formatted.includes("E = (8 × 10)") &&
	              formatted.includes("(5000 / (2 × 100))") &&
	              formatted.includes("E = 55");
	return assert(valid, "Formatted calculation should be readable");
});

// Test 6: Error Handling
test("Error Handling - Invalid Quality Score", () => {
	try {
		calculateEfficiencyIndex(15, 5000, 2.0); // Q > 10
		return assert(false, "Should throw error for Q > 10");
	} catch (error) {
		return assert(error.message.includes("1-10"), "Should validate quality range");
	}
});

test("Error Handling - Invalid CF", () => {
	try {
		calculateEfficiencyIndex(8, 5000, 15.0); // CF > 10
		return assert(false, "Should throw error for CF > 10");
	} catch (error) {
		return assert(error.message.includes("1.0-10.0"), "Should validate CF range");
	}
});

test("Error Handling - Negative Tokens", () => {
	try {
		calculateEfficiencyIndex(8, -1000, 2.0);
		return assert(false, "Should throw error for negative tokens");
	} catch (error) {
		return assert(error.message.includes("non-negative"), "Should validate token range");
	}
});

// Test 7: Real-World Examples from Design Doc
test("Real Example 1: Simple Bug Fix", () => {
	// CF=2, Q=8, T=5k → E=55 (Good)
	const E = calculateEfficiencyIndex(8, 5000, 2.0);
	const judgment = determineJudgment(E);
	return assert(judgment === "Good", `Simple bug fix should be Good, got ${judgment} (E=${E})`);
});

test("Real Example 2: Complex Feature (Inefficient)", () => {
	// CF=7.5, Q=8, T=75k → E=-20 (Critical)
	const E = calculateEfficiencyIndex(8, 75000, 7.5);
	const judgment = determineJudgment(E);
	return assert(judgment === "Critical", `Inefficient complex feature should be Critical, got ${judgment} (E=${E})`);
});

test("Real Example 3: Efficient Implementation", () => {
	// CF=5, Q=9, T=15k → E=60 (Good)
	const E = calculateEfficiencyIndex(9, 15000, 5.0);
	const judgment = determineJudgment(E);
	return assert(judgment === "Good", `Efficient implementation should be Good, got ${judgment} (E=${E})`);
});

test("Real Example 4: Low Quality", () => {
	// CF=4, Q=4, T=10k → E=0 (Failed)
	const E = calculateEfficiencyIndex(4, 10000, 4.0);
	const judgment = determineJudgment(E);
	return assert(judgment === "Failed", `Low quality should be Failed, got ${judgment} (E=${E})`);
});

// Summary
log(`\n${"=".repeat(60)}`, "blue");
log(`Test Results: ${passedTests}/${totalTests} passed`,
    passedTests === totalTests ? "green" : "yellow");

if (passedTests === totalTests) {
	log("\n✓ All tests passed! Token calculator is working correctly.", "green");
	process.exit(0);
} else {
	log(`\n✗ ${totalTests - passedTests} test(s) failed. Please review the implementation.`, "red");
	process.exit(1);
}
