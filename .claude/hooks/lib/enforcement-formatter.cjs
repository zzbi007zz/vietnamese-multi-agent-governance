#!/usr/bin/env node
/**
 * Enforcement Formatter
 * Formats enforcement actions for inclusion in audit reports
 */

const fs = require("fs");
const path = require("path");

/**
 * Format enforcement actions as markdown table
 */
function formatEnforcementActions(enforcementData) {
  if (!enforcementData || !enforcementData.actions || enforcementData.actions.length === 0) {
    return "No enforcement actions executed (judgment pending Director approval).";
  }

  const { judgment, actions, timestamp, agent } = enforcementData;

  let output = `**Executed:** ${timestamp}\n`;
  output += `**Judgment Applied:** ${judgment}\n\n`;

  output += "| Action Type | Details | Impact |\n";
  output += "|-------------|---------|--------|\n";

  actions.forEach(action => {
    const details = action.from && action.to
      ? `${action.from} → ${action.to}`
      : action.description || "N/A";

    output += `| ${action.type} | ${details} | ${action.impact} |\n`;
  });

  if (agent) {
    output += `\n**Updated Agent Configuration:**\n`;
    output += "```json\n";
    output += JSON.stringify({
      model_tier: agent.current_tier,
      context_window: agent.current_context,
      upgrade_tier: agent.upgrade_tier,
      downgrade_tier: agent.downgrade_tier
    }, null, 2);
    output += "\n```\n";
  }

  const isReversible = judgment === "Excellent" || judgment === "Critical" || judgment === "Failed";
  output += `\n**Reversibility:** ${isReversible ? "Yes - Changes can be undone via backup restoration" : "N/A - No resource modifications made"}`;

  return output;
}

/**
 * Format enforcement summary for Director briefing
 */
function formatEnforcementSummary(enforcementData) {
  if (!enforcementData || !enforcementData.actions) {
    return "⏳ Enforcement pending";
  }

  const { judgment, actions } = enforcementData;
  const actionCount = actions.length;

  const emoji = {
    "Excellent": "🎉",
    "Good": "✅",
    "Poor": "⚠️",
    "Critical": "🚨",
    "Failed": "❌"
  };

  let summary = `${emoji[judgment] || "⚖️"} **${judgment}** - ${actionCount} action${actionCount !== 1 ? "s" : ""} executed\n\n`;

  actions.forEach((action, idx) => {
    summary += `${idx + 1}. **[${action.type}]** ${action.description}\n`;
  });

  return summary;
}

/**
 * Create enforcement log file
 */
function createEnforcementLog(taskId, enforcementData) {
  const logPath = path.join(process.cwd(), `plans/reports/enforcement-${taskId}.json`);

  const logData = {
    task_id: taskId,
    timestamp: enforcementData.timestamp,
    agent: enforcementData.agent?.current_tier ? {
      name: taskId.split("-")[0], // Extract agent name from task ID
      tier: enforcementData.agent.current_tier,
      context: enforcementData.agent.current_context
    } : null,
    judgment: enforcementData.judgment,
    actions: enforcementData.actions,
    backup_path: enforcementData.backupPath || null,
    reversible: enforcementData.backupPath !== null
  };

  fs.writeFileSync(logPath, JSON.stringify(logData, null, 2));
  return logPath;
}

/**
 * Read enforcement log
 */
function readEnforcementLog(taskId) {
  const logPath = path.join(process.cwd(), `plans/reports/enforcement-${taskId}.json`);

  if (!fs.existsSync(logPath)) {
    return null;
  }

  return JSON.parse(fs.readFileSync(logPath, "utf-8"));
}

module.exports = {
  formatEnforcementActions,
  formatEnforcementSummary,
  createEnforcementLog,
  readEnforcementLog
};
