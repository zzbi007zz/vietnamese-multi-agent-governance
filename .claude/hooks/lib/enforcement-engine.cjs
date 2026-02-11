#!/usr/bin/env node
/**
 * Enforcement Engine
 * Executes reward/penalty actions based on Efficiency Index judgments
 */

const fs = require("fs");
const path = require("path");

/**
 * Load agent resource configuration
 */
function loadResourceConfig() {
  const configPath = path.join(process.cwd(), ".claude/config/agent-resources.json");
  if (!fs.existsSync(configPath)) {
    throw new Error(`Resource config not found: ${configPath}`);
  }
  return JSON.parse(fs.readFileSync(configPath, "utf-8"));
}

/**
 * Save updated resource configuration
 */
function saveResourceConfig(config) {
  const configPath = path.join(process.cwd(), ".claude/config/agent-resources.json");

  // Create backup before modification
  const backupPath = configPath.replace(".json", `.backup-${Date.now()}.json`);
  if (fs.existsSync(configPath)) {
    fs.copyFileSync(configPath, backupPath);
  }

  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  return backupPath;
}

/**
 * Execute reward actions (E >= 80)
 */
function executeReward(agentName, config) {
  const agent = config.agents[agentName];
  if (!agent) {
    throw new Error(`Agent not found: ${agentName}`);
  }

  const actions = [];

  // Upgrade model tier if possible
  if (agent.upgrade_tier) {
    actions.push({
      type: "model_upgrade",
      from: agent.current_tier,
      to: agent.upgrade_tier,
      description: `Model upgraded from ${agent.current_tier} to ${agent.upgrade_tier}`,
      impact: "Higher quality outputs, increased cost"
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
      type: "context_increase",
      from: agent.current_context,
      to: newContext,
      description: `Context window increased by ${((newContext / agent.current_context - 1) * 100).toFixed(1)}%`,
      impact: "More context for complex tasks"
    });
    agent.current_context = newContext;
  }

  // Grant priority access flag
  actions.push({
    type: "priority_access",
    description: "Agent granted priority execution status",
    impact: "Preferential resource allocation"
  });

  return { agent, actions };
}

/**
 * Execute penalty actions (E < 20)
 */
function executePenalty(agentName, config) {
  const agent = config.agents[agentName];
  if (!agent) {
    throw new Error(`Agent not found: ${agentName}`);
  }

  const actions = [];

  // Downgrade model tier if possible
  if (agent.downgrade_tier) {
    actions.push({
      type: "model_downgrade",
      from: agent.current_tier,
      to: agent.downgrade_tier,
      description: `Model downgraded from ${agent.current_tier} to ${agent.downgrade_tier}`,
      impact: "Reduced quality outputs, lower cost"
    });
    agent.current_tier = agent.downgrade_tier;
  }

  // Reduce context window by 20%
  const newContext = Math.max(
    Math.floor(agent.current_context * 0.8),
    agent.min_context
  );
  if (newContext < agent.current_context) {
    actions.push({
      type: "context_reduction",
      from: agent.current_context,
      to: newContext,
      description: `Context window reduced by ${((1 - newContext / agent.current_context) * 100).toFixed(1)}%`,
      impact: "Limited context for tasks"
    });
    agent.current_context = newContext;
  }

  // Flag for prompt restructuring
  actions.push({
    type: "prompt_review_required",
    description: "System prompt requires optimization review",
    impact: "Manual intervention needed"
  });

  // Add monitoring requirement
  actions.push({
    type: "monitoring_enabled",
    description: "Agent performance monitoring activated",
    impact: "Next 2 tasks will be closely monitored"
  });

  return { agent, actions };
}

/**
 * Execute warning actions (20 <= E < 50)
 */
function executeWarning(agentName, config) {
  const agent = config.agents[agentName];
  if (!agent) {
    throw new Error(`Agent not found: ${agentName}`);
  }

  const actions = [
    {
      type: "monitoring_enabled",
      description: "Performance monitoring enabled for next 2 tasks",
      impact: "Close tracking without resource changes"
    },
    {
      type: "review_flagged",
      description: "Agent flagged for performance review",
      impact: "Director will assess pattern if issues persist"
    }
  ];

  return { agent, actions };
}

/**
 * Execute no-action (50 <= E < 80)
 */
function executeNoAction(agentName, config) {
  const agent = config.agents[agentName];
  if (!agent) {
    throw new Error(`Agent not found: ${agentName}`);
  }

  const actions = [
    {
      type: "no_change",
      description: "Acceptable performance - no changes required",
      impact: "Resources maintained at current levels"
    }
  ];

  return { agent, actions };
}

/**
 * Map judgment category to enforcement function
 */
function getEnforcementFunction(judgmentCategory) {
  const mapping = {
    "Excellent": executeReward,
    "Good": executeNoAction,
    "Poor": executeWarning,
    "Critical": executePenalty,
    "Failed": executePenalty
  };

  const enforcementFn = mapping[judgmentCategory];
  if (!enforcementFn) {
    throw new Error(`Unknown judgment category: ${judgmentCategory}`);
  }

  return enforcementFn;
}

/**
 * Main enforcement function
 */
function enforceJudgment(agentName, judgmentCategory) {
  const config = loadResourceConfig();

  // Validate agent exists
  if (!config.agents[agentName]) {
    throw new Error(`Agent not found: ${agentName}`);
  }

  // Get enforcement function for judgment
  const enforcementFn = getEnforcementFunction(judgmentCategory);

  // Execute enforcement
  const result = enforcementFn(agentName, config);

  // Save updated config (for Reward/Penalty only)
  let backupPath = null;
  if (judgmentCategory === "Excellent" || judgmentCategory === "Critical" || judgmentCategory === "Failed") {
    config.agents[agentName] = result.agent;
    backupPath = saveResourceConfig(config);
  }

  return {
    ...result,
    backupPath,
    judgment: judgmentCategory,
    timestamp: new Date().toISOString()
  };
}

/**
 * Revert enforcement (undo last penalty/reward)
 */
function revertEnforcement(backupPath) {
  if (!backupPath || !fs.existsSync(backupPath)) {
    throw new Error("Backup file not found - cannot revert enforcement");
  }

  const configPath = path.join(process.cwd(), ".claude/config/agent-resources.json");
  fs.copyFileSync(backupPath, configPath);

  return {
    success: true,
    message: "Enforcement reverted successfully",
    restoredFrom: backupPath
  };
}

module.exports = {
  enforceJudgment,
  executeReward,
  executePenalty,
  executeWarning,
  executeNoAction,
  loadResourceConfig,
  saveResourceConfig,
  revertEnforcement,
  getEnforcementFunction
};
