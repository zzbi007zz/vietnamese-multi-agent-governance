#!/usr/bin/env node
/**
 * Test: Enforcement Engine
 * Validates reward/penalty execution logic
 */

const fs = require("fs");
const path = require("path");
const {
  enforceJudgment,
  executeReward,
  executePenalty,
  executeWarning,
  executeNoAction,
  loadResourceConfig,
  saveResourceConfig,
  revertEnforcement
} = require("../hooks/lib/enforcement-engine.cjs");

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

function assertThrows(fn, message) {
  try {
    fn();
    testsFailed++;
    console.error(`❌ ${message} (expected error but none thrown)`);
  } catch (err) {
    testsPassed++;
    console.log(`✅ ${message}`);
  }
}

// Create test config
function createTestConfig() {
  return {
    agents: {
      "test-agent": {
        current_tier: "sonnet",
        current_context: 100000,
        upgrade_tier: "opus",
        downgrade_tier: "haiku",
        max_context: 200000,
        min_context: 50000
      },
      "test-agent-2": {
        current_tier: "haiku",
        current_context: 50000,
        upgrade_tier: "sonnet",
        downgrade_tier: null,
        max_context: 100000,
        min_context: 50000
      }
    },
    model_tiers: {
      opus: { cost: 3, quality: 10 },
      sonnet: { cost: 2, quality: 7 },
      haiku: { cost: 1, quality: 5 }
    }
  };
}

console.log("=== Enforcement Engine Tests ===\n");

// Test 1: Load config
console.log("Test 1: Load resource configuration");
try {
  const config = loadResourceConfig();
  assert(config.agents !== undefined, "Config has agents");
  assert(config.model_tiers !== undefined, "Config has model tiers");
  assert(config.agents.director !== undefined, "Director agent exists");
  assert(config.agents.qc !== undefined, "QC agent exists");
  assert(config.agents.accountant !== undefined, "Accountant agent exists");
} catch (err) {
  testsFailed++;
  console.error(`❌ Failed to load config: ${err.message}`);
}

// Test 2: Execute reward
console.log("\nTest 2: Execute reward actions (E >= 80)");
const config = createTestConfig();
const rewardResult = executeReward("test-agent", config);

assert(rewardResult.agent.current_tier === "opus", "Model upgraded to opus");
assert(rewardResult.agent.current_context === 120000, "Context increased by 20% (100k -> 120k)");
assert(rewardResult.actions.length === 3, "3 reward actions executed");
assert(rewardResult.actions[0].type === "model_upgrade", "First action is model upgrade");
assert(rewardResult.actions[1].type === "context_increase", "Second action is context increase");
assert(rewardResult.actions[2].type === "priority_access", "Third action is priority access");

// Test 3: Execute penalty
console.log("\nTest 3: Execute penalty actions (E < 20)");
const config2 = createTestConfig();
const penaltyResult = executePenalty("test-agent", config2);

assert(penaltyResult.agent.current_tier === "haiku", "Model downgraded to haiku");
assert(penaltyResult.agent.current_context === 80000, "Context reduced by 20% (100k -> 80k)");
assert(penaltyResult.actions.length === 4, "4 penalty actions executed");
assert(penaltyResult.actions[0].type === "model_downgrade", "First action is model downgrade");
assert(penaltyResult.actions[1].type === "context_reduction", "Second action is context reduction");
assert(penaltyResult.actions[2].type === "prompt_review_required", "Third action is prompt review");
assert(penaltyResult.actions[3].type === "monitoring_enabled", "Fourth action is monitoring");

// Test 4: Execute warning
console.log("\nTest 4: Execute warning actions (20 <= E < 50)");
const config3 = createTestConfig();
const warningResult = executeWarning("test-agent", config3);

assert(warningResult.agent.current_tier === "sonnet", "Model tier unchanged");
assert(warningResult.agent.current_context === 100000, "Context unchanged");
assert(warningResult.actions.length === 2, "2 warning actions executed");
assert(warningResult.actions[0].type === "monitoring_enabled", "First action is monitoring");
assert(warningResult.actions[1].type === "review_flagged", "Second action is review flag");

// Test 5: Execute no action
console.log("\nTest 5: Execute no-action (50 <= E < 80)");
const config4 = createTestConfig();
const noActionResult = executeNoAction("test-agent", config4);

assert(noActionResult.agent.current_tier === "sonnet", "Model tier unchanged");
assert(noActionResult.agent.current_context === 100000, "Context unchanged");
assert(noActionResult.actions.length === 1, "1 no-action executed");
assert(noActionResult.actions[0].type === "no_change", "Action is no_change");

// Test 6: Enforce judgment - Excellent
console.log("\nTest 6: Enforce judgment (Excellent)");
const config5 = createTestConfig();
const configPath = path.join(process.cwd(), ".claude/config/agent-resources.json");
const originalConfig = fs.readFileSync(configPath, "utf-8");

try {
  // Temporarily replace config
  fs.writeFileSync(configPath, JSON.stringify(config5, null, 2));

  const result = enforceJudgment("test-agent", "Excellent");
  assert(result.judgment === "Excellent", "Judgment is Excellent");
  assert(result.agent.current_tier === "opus", "Model upgraded");
  assert(result.backupPath !== null, "Backup created");
  assert(fs.existsSync(result.backupPath), "Backup file exists");

  // Verify config was saved
  const updatedConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));
  assert(updatedConfig.agents["test-agent"].current_tier === "opus", "Config updated with new tier");
  assert(updatedConfig.agents["test-agent"].current_context === 120000, "Config updated with new context");

  // Test revert
  const revertResult = revertEnforcement(result.backupPath);
  assert(revertResult.success === true, "Revert successful");

  const revertedConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));
  assert(revertedConfig.agents["test-agent"].current_tier === "sonnet", "Tier reverted to sonnet");
  assert(revertedConfig.agents["test-agent"].current_context === 100000, "Context reverted to 100k");

} finally {
  // Restore original config
  fs.writeFileSync(configPath, originalConfig);
}

// Test 7: Enforce judgment - Critical
console.log("\nTest 7: Enforce judgment (Critical)");
const config6 = createTestConfig();

try {
  fs.writeFileSync(configPath, JSON.stringify(config6, null, 2));

  const result = enforceJudgment("test-agent", "Critical");
  assert(result.judgment === "Critical", "Judgment is Critical");
  assert(result.agent.current_tier === "haiku", "Model downgraded");
  assert(result.backupPath !== null, "Backup created");

  const updatedConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));
  assert(updatedConfig.agents["test-agent"].current_tier === "haiku", "Config updated with downgraded tier");

} finally {
  fs.writeFileSync(configPath, originalConfig);
}

// Test 8: Enforce judgment - Good (no config change)
console.log("\nTest 8: Enforce judgment (Good - no config change)");
const config7 = createTestConfig();

try {
  fs.writeFileSync(configPath, JSON.stringify(config7, null, 2));

  const result = enforceJudgment("test-agent", "Good");
  assert(result.judgment === "Good", "Judgment is Good");
  assert(result.backupPath === null, "No backup created (no changes)");
  assert(result.actions[0].type === "no_change", "No-change action");

  const updatedConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));
  assert(updatedConfig.agents["test-agent"].current_tier === "sonnet", "Config unchanged");

} finally {
  fs.writeFileSync(configPath, originalConfig);
}

// Test 9: Boundary - cannot upgrade past max tier
console.log("\nTest 9: Boundary - agent with no upgrade tier");
const config8 = createTestConfig();
config8.agents["test-agent"].current_tier = "opus";
config8.agents["test-agent"].upgrade_tier = null;

const boundaryReward = executeReward("test-agent", config8);
assert(boundaryReward.agent.current_tier === "opus", "Tier remains opus (no upgrade available)");
assert(boundaryReward.actions.find(a => a.type === "model_upgrade") === undefined, "No model upgrade action");

// Test 10: Boundary - cannot downgrade past min tier
console.log("\nTest 10: Boundary - agent with no downgrade tier");
const config9 = createTestConfig();
const boundaryPenalty = executePenalty("test-agent-2", config9);
assert(boundaryPenalty.agent.current_tier === "haiku", "Tier remains haiku (no downgrade available)");
assert(boundaryPenalty.actions.find(a => a.type === "model_downgrade") === undefined, "No model downgrade action");

// Test 11: Boundary - context cannot exceed max
console.log("\nTest 11: Boundary - context at max limit");
const config10 = createTestConfig();
config10.agents["test-agent"].current_context = 200000; // at max
const maxContextReward = executeReward("test-agent", config10);
assert(maxContextReward.agent.current_context === 200000, "Context remains at max (200k)");

// Test 12: Boundary - context cannot go below min
console.log("\nTest 12: Boundary - context at min limit");
const config11 = createTestConfig();
config11.agents["test-agent"].current_context = 50000; // at min
const minContextPenalty = executePenalty("test-agent", config11);
assert(minContextPenalty.agent.current_context === 50000, "Context remains at min (50k)");

// Test 13: Error handling - unknown agent
console.log("\nTest 13: Error handling - unknown agent");
const config12 = createTestConfig();
assertThrows(
  () => executeReward("nonexistent-agent", config12),
  "Throws error for unknown agent"
);

// Test 14: Error handling - unknown judgment
console.log("\nTest 14: Error handling - unknown judgment category");
try {
  fs.writeFileSync(configPath, JSON.stringify(config12, null, 2));
  assertThrows(
    () => enforceJudgment("test-agent", "InvalidJudgment"),
    "Throws error for invalid judgment"
  );
} finally {
  fs.writeFileSync(configPath, originalConfig);
}

// Test 15: Action details validation
console.log("\nTest 15: Action details contain required fields");
const config13 = createTestConfig();
const actionResult = executeReward("test-agent", config13);

actionResult.actions.forEach((action, idx) => {
  assert(action.type !== undefined, `Action ${idx + 1} has type`);
  assert(action.description !== undefined, `Action ${idx + 1} has description`);
  assert(action.impact !== undefined, `Action ${idx + 1} has impact`);
});

// Summary
console.log("\n=== Test Summary ===");
console.log(`✅ Passed: ${testsPassed}`);
console.log(`❌ Failed: ${testsFailed}`);
console.log(`Total: ${testsPassed + testsFailed}`);

if (testsFailed > 0) {
  console.log("\n⚠️  Some tests failed!");
  process.exit(1);
} else {
  console.log("\n🎉 All tests passed!");
  process.exit(0);
}
