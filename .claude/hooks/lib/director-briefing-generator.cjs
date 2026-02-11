#!/usr/bin/env node
/**
 * Director Briefing Generator
 * Creates transparent CF declarations before task execution
 */

const fs = require("fs");
const path = require("path");

// CF calculation based on keywords
const COMPLEXITY_KEYWORDS = {
  critical: ["architecture", "redesign", "migration", "refactor", "breaking-change", "system-wide"],
  complex: ["multi-service", "integration", "distributed", "security-critical", "data-migration"],
  moderate: ["multi-file", "api", "endpoint", "feature", "component"],
  simple: ["single-file", "update", "add", "modify"],
  trivial: ["fix", "typo", "doc", "comment", "formatting"]
};

function calculateCF(taskDescription) {
  const lower = taskDescription.toLowerCase();

  // Check keywords by priority
  for (const keyword of COMPLEXITY_KEYWORDS.critical) {
    if (lower.includes(keyword)) return Math.min(10.0, 8.0 + Math.random() * 2);
  }
  for (const keyword of COMPLEXITY_KEYWORDS.complex) {
    if (lower.includes(keyword)) return Math.min(8.0, 6.0 + Math.random() * 2);
  }
  for (const keyword of COMPLEXITY_KEYWORDS.moderate) {
    if (lower.includes(keyword)) return Math.min(6.0, 4.0 + Math.random() * 2);
  }
  for (const keyword of COMPLEXITY_KEYWORDS.simple) {
    if (lower.includes(keyword)) return Math.min(4.0, 2.0 + Math.random() * 2);
  }

  // Default trivial
  return Math.min(2.0, 1.0 + Math.random());
}

function generateBriefing(params) {
  const {taskDescription, briefingId, agentList} = params;
  const cf = params.complexityFactor || calculateCF(taskDescription);
  const tokenBudget = (cf * 100 * 10).toFixed(0);
  const timestamp = new Date().toISOString();

  return {
    timestamp,
    task_description: taskDescription,
    briefing_id: briefingId,
    complexity_factor: cf.toFixed(1),
    cf_rationale: `Analyzed keywords: CF=${cf.toFixed(1)}`,
    token_budget: tokenBudget,
    delegated_agents: agentList || "TBD",
    lock_timestamp: timestamp,
    briefing_path: `plans/reports/director-briefing-${briefingId}.md`
  };
}

module.exports = {calculateCF, generateBriefing, COMPLEXITY_KEYWORDS};
