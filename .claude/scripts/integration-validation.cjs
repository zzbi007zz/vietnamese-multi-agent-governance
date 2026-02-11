#!/usr/bin/env node
/**
 * Integration Validation Suite
 * Validates complete governance workflow end-to-end
 */

const fs = require("fs");
const path = require("path");

const { calculateCF, generateBriefing } = require("../hooks/lib/director-briefing-generator.cjs");
const { calculateEfficiencyIndex, determineJudgment, getRecommendedAction } = require("../hooks/lib/token-calculator.cjs");
const { generateReportData } = require("../hooks/lib/audit-report-generator.cjs");
const { enforceJudgment, loadResourceConfig } = require("../hooks/lib/enforcement-engine.cjs");
const { formatEnforcementActions } = require("../hooks/lib/enforcement-formatter.cjs");

let testsPassed = 0;
let testsFailed = 0;

function assert(condition, message) {
  if (condition) {
    testsPassed++;
    console.log(`✅ ${message}`);
  } else {
    testsFailed++;
    console.error(`❌ ${message}`);
  }
}

console.log("=== Vietnamese Multi-Agent Orchestration - Integration Tests ===\n");

// Test 1: Complete workflow - Simple task, high quality
console.log("Test 1: Complete Governance Workflow - Simple Task (High Quality)");
{
  const taskDesc = "Fix typo in README file";
  const taskId = "test-simple-001";

  // Step 1: Director briefing
  const briefing = generateBriefing({
    taskDescription: taskDesc,
    briefingId: taskId,
    agentList: "planner"
  });

  assert(briefing.complexity_factor >= 1.0 && briefing.complexity_factor <= 3.0, "CF in simple range (1.0-3.0)");
  assert(briefing.briefing_id === taskId, "Briefing ID matches task ID");
  assert(briefing.lock_timestamp !== undefined, "Briefing locked with timestamp");

  // Step 2: Task execution (simulated)
  const startTokens = 10000;
  const endTokens = 10500; // 500 tokens used
  const tokenDelta = endTokens - startTokens;

  // Step 3: QC scoring (simulated)
  const qualityScore = 9; // High quality

  // Step 4: Accountant calculation
  const cf = parseFloat(briefing.complexity_factor);
  const E = calculateEfficiencyIndex(qualityScore, tokenDelta, cf);
  const judgment = determineJudgment(E);

  assert(E > 80, `E score is Excellent (E=${E.toFixed(2)} > 80)`);
  assert(judgment === "Excellent", `Judgment is Excellent (got: ${judgment})`);

  // Step 5: Enforcement (dry run - no actual config change)
  const action = getRecommendedAction(judgment);
  assert(action.includes("upgrade") || action.includes("Reward"), "Recommended action is reward/upgrade");

  console.log(`   Workflow: ${taskDesc} → CF=${cf} → Q=${qualityScore} → T=${tokenDelta} → E=${E.toFixed(2)} → ${judgment} ✅\n`);
}

// Test 2: Complete workflow - Complex task, low quality
console.log("Test 2: Complete Governance Workflow - Complex Task (Low Quality)");
{
  const taskDesc = "Implement complete microservice architecture with distributed tracing";
  const taskId = "test-complex-001";

  // Step 1: Director briefing
  const briefing = generateBriefing({
    taskDescription: taskDesc,
    briefingId: taskId,
    agentList: "planner, developer, tester"
  });

  assert(briefing.complexity_factor >= 6.0 && briefing.complexity_factor <= 10.0, "CF in complex range (6.0-10.0)");

  // Step 2: Task execution
  const startTokens = 20000;
  const endTokens = 35000; // 15000 tokens used (high usage)
  const tokenDelta = endTokens - startTokens;

  // Step 3: QC scoring
  const qualityScore = 4; // Below threshold

  // Step 4: Accountant calculation
  const cf = parseFloat(briefing.complexity_factor);
  const E = calculateEfficiencyIndex(qualityScore, tokenDelta, cf);
  const judgment = determineJudgment(E);

  assert(E === 0, `E score is 0 due to quality gate (Q=${qualityScore} < 5)`);
  assert(judgment === "Failed", `Judgment is Failed (got: ${judgment})`);

  // Step 5: Enforcement action
  const action = getRecommendedAction(judgment);
  assert(action.includes("rework") || action.includes("Mandatory"), "Recommended action is mandatory rework");

  console.log(`   Workflow: ${taskDesc} → CF=${cf} → Q=${qualityScore} → T=${tokenDelta} → E=${E} → ${judgment} ✅\n`);
}

// Test 3: Moderate task with acceptable performance
console.log("Test 3: Complete Governance Workflow - Moderate Task (Good Performance)");
{
  const taskDesc = "Add new API endpoint with tests";
  const taskId = "test-moderate-001";

  // Director briefing
  const briefing = generateBriefing({
    taskDescription: taskDesc,
    briefingId: taskId
  });

  assert(briefing.complexity_factor >= 3.0 && briefing.complexity_factor <= 7.0, "CF in moderate range (3.0-7.0)");

  // Task execution
  const cf = parseFloat(briefing.complexity_factor);
  const tokenDelta = 3000;
  const qualityScore = 7;

  // E calculation
  const E = calculateEfficiencyIndex(qualityScore, tokenDelta, cf);
  const judgment = determineJudgment(E);

  assert(E >= 50 && E < 80, `E score is Good (50 <= ${E.toFixed(2)} < 80)`);
  assert(judgment === "Good", `Judgment is Good (got: ${judgment})`);

  const action = getRecommendedAction(judgment);
  assert(action.includes("Maintain") || action.includes("No Action"), "Recommended action is maintain/no action");

  console.log(`   Workflow: ${taskDesc} → CF=${cf} → Q=${qualityScore} → T=${tokenDelta} → E=${E.toFixed(2)} → ${judgment} ✅\n`);
}

// Test 4: Integration - All modules work together
console.log("Test 4: Module Integration - All Components Connected");
{
  // Test CF calculator
  const simpleCF = calculateCF("fix typo");
  const complexCF = calculateCF("architecture redesign with migration");

  assert(simpleCF < complexCF, "Simple task CF < Complex task CF");
  assert(simpleCF >= 1.0 && simpleCF <= 3.0, "Simple CF in expected range");
  assert(complexCF >= 7.0 && complexCF <= 10.0, "Complex CF in expected range");

  // Test E calculator with different scenarios
  const scenarios = [
    { q: 9, t: 500, cf: 2.0, expectedJudgment: "Excellent" },
    { q: 7, t: 3000, cf: 5.0, expectedJudgment: "Good" },
    { q: 6, t: 8000, cf: 4.0, expectedJudgment: "Poor" },
    { q: 3, t: 1000, cf: 3.0, expectedJudgment: "Failed" }
  ];

  scenarios.forEach((s, idx) => {
    const E = calculateEfficiencyIndex(s.q, s.t, s.cf);
    const judgment = determineJudgment(E);
    assert(judgment === s.expectedJudgment, `Scenario ${idx + 1}: Q=${s.q} T=${s.t} CF=${s.cf} → ${judgment} (expected: ${s.expectedJudgment})`);
  });

  console.log(`   All modules integrated correctly ✅\n`);
}

// Test 5: Resource config validation
console.log("Test 5: Resource Configuration Validation");
{
  const config = loadResourceConfig();

  assert(config.agents !== undefined, "Agent resources defined");
  assert(config.model_tiers !== undefined, "Model tiers defined");

  const agentNames = ["director", "qc", "accountant", "planner", "tester", "code-reviewer"];
  agentNames.forEach(name => {
    assert(config.agents[name] !== undefined, `Agent '${name}' configured`);
    const agent = config.agents[name];
    assert(agent.current_tier !== undefined, `${name} has current_tier`);
    assert(agent.current_context !== undefined, `${name} has current_context`);
    assert(agent.max_context >= agent.min_context, `${name} max >= min context`);
  });

  const tiers = ["opus", "sonnet", "haiku"];
  tiers.forEach(tier => {
    assert(config.model_tiers[tier] !== undefined, `Tier '${tier}' defined`);
  });

  console.log(`   Resource configuration valid ✅\n`);
}

// Test 6: Enforcement integration
console.log("Test 6: Enforcement Integration with Judgment");
{
  const judgments = ["Excellent", "Good", "Poor", "Critical", "Failed"];

  judgments.forEach(judgment => {
    try {
      const result = enforceJudgment("planner", judgment);
      assert(result.judgment === judgment, `Enforcement for ${judgment} executed`);
      assert(result.actions !== undefined && result.actions.length > 0, `${judgment} has actions`);
    } catch (err) {
      testsFailed++;
      console.error(`❌ Enforcement for ${judgment} failed: ${err.message}`);
    }
  });

  console.log(`   Enforcement integrated with all judgment categories ✅\n`);
}

// Test 7: Data flow validation
console.log("Test 7: End-to-End Data Flow");
{
  // Simulate complete data flow
  const task = {
    description: "Add user authentication feature",
    id: "test-e2e-001"
  };

  // 1. Briefing generation
  const briefing = generateBriefing({
    taskDescription: task.description,
    briefingId: task.id,
    agentList: "planner, developer, tester"
  });

  // 2. Execution metrics
  const metrics = {
    quality: 8,
    tokens: 7500,
    cf: parseFloat(briefing.complexity_factor)
  };

  // 3. E calculation
  const E = calculateEfficiencyIndex(metrics.quality, metrics.tokens, metrics.cf);
  const judgment = determineJudgment(E);

  // 4. Enforcement
  const enforcement = enforceJudgment("planner", judgment);

  // 5. Validate complete data flow
  assert(briefing.complexity_factor !== undefined, "Briefing has CF");
  assert(E !== undefined && !isNaN(E), "E score calculated");
  assert(judgment !== undefined, "Judgment determined");
  assert(enforcement.actions !== undefined, "Enforcement actions defined");

  console.log(`   Data flow: Briefing → Metrics → E Score → Judgment → Enforcement ✅`);
  console.log(`   Complete workflow validated: CF=${metrics.cf} → Q=${metrics.quality} → T=${metrics.tokens} → E=${E.toFixed(2)} → ${judgment}\n`);
}

// Summary
console.log("=== Integration Test Summary ===");
console.log(`✅ Passed: ${testsPassed}`);
console.log(`❌ Failed: ${testsFailed}`);
console.log(`Total: ${testsPassed + testsFailed}`);

if (testsFailed > 0) {
  console.log("\n⚠️  Some integration tests failed!");
  process.exit(1);
} else {
  console.log("\n🎉 All integration tests passed!");
  console.log("\n✅ Vietnamese Multi-Agent Orchestration System validated end-to-end");
  console.log("   - Briefing protocol operational");
  console.log("   - Token tracking integrated");
  console.log("   - E score calculation accurate");
  console.log("   - Judgment classification correct");
  console.log("   - Enforcement engine functional");
  console.log("   - All modules connected properly");
  process.exit(0);
}
