# ClaudeKit Engineer Framework

A production-ready framework for AI-powered agent orchestration with transparent governance, token efficiency tracking, and quality enforcement.

## Overview

ClaudeKit Engineer enables:
- User requirement analysis and sub-agent task delegation
- Standardized workflow enforcement for feature delivery
- Context efficiency management and skill execution
- Vietnamese Multi-Agent Governance Orchestration System with transparent rules, token tracking, and reward/penalty enforcement

## Project Structure

```
agents/
├── .claude/                    # Core framework
│   ├── rules/                  # Workflow protocols
│   │   ├── primary-workflow.md
│   │   ├── development-rules.md
│   │   ├── orchestration-protocol.md
│   │   └── documentation-management.md
│   ├── agents/                 # Specialized sub-agents
│   ├── skills/                 # Modular capabilities
│   │   ├── ai-multimodal/
│   │   ├── context-engineering/
│   │   └── ...
│   ├── hooks/lib/             # Governance modules
│   │   ├── token-calculator.cjs
│   │   ├── audit-report-generator.cjs
│   │   ├── director-briefing-generator.cjs
│   │   ├── enforcement-engine.cjs
│   │   └── enforcement-formatter.cjs
│   └── scripts/                # Utility scripts
│       └── scan_skills.py
├── plans/                      # Implementation plans and reports
│   └── reports/
├── CLAUDE.md                   # Project governance root
└── AGENTS.md                   # Project overview
```

## Key Technologies

- **Languages:** Python, Node.js/TypeScript
- **Python Dependencies:** google-genai, pypdf
- **Tools:** gh (GitHub integration), psql (Postgres), imagemagick
- **Visualization:** Mermaid.js v11, markdown-novel-viewer

## Vietnamese Multi-Agent Governance System

Production-ready governance with 7 completed phases and 153 passing tests.

### Core Concepts

**Efficiency Index (E):**
```
E = (Quality × 10) - (TokenUsed / (CF × 100))
```

Where:
- Quality: Output score (1-10, must be ≥ 5)
- TokenUsed: Actual tokens consumed
- CF: Complexity Factor (1.0-10.0, declared upfront)

### Governance Workflow

```
User Request
          │
          ▼
Director Briefing
- Analyze task complexity
- Calculate CF (1.0-10.0)
- Publish penalty framework
- Lock briefing (immutable)
          │
          ▼
Task Execution
- Delegate to worker agents
- Track token consumption
- Capture execution metrics
          │
          ▼
QC Evaluation
- Score output quality (1-10)
- 5 dimensions weighted
- Enforce Q ≥ 5 threshold
          │
          ▼
Accountant Report
- Calculate E score
- Determine judgment category
- Generate audit report
- Provide recommendations
          │
          ▼
Director Enforcement
- Execute judgment actions
- Modify agent resources
- Create enforcement log
- Complete audit trail
```

### Governance Agents

| Agent | Role |
|-------|------|
| Director | Orchestration, CF declaration, enforcement |
| QC | Quality scoring (1-10), 5 dimensions weighted |
| Accountant | Audit reports, E score calculation |

### Enforcement Actions

- Model upgrades/downgrades
- Context window adjustments
- Monitoring intensity changes
- Cumulative penalty tracking

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.8+
- Claude Code CLI

### Installation

1. Clone the repository
2. Install Python dependencies:
   ```bash
   .claude/skills/.venv/bin/pip install google-genai pypdf
   ```

### Usage

The framework is automatically invoked through Claude Code CLI. Key files control behavior:

- `CLAUDE.md`: Root governance configuration
- `.claude/rules/`: Workflow protocols
- `.claude/agents/`: Agent definitions
- `.claude/skills/`: Skill modules

## Key Workflows

### Primary Workflow

1. **Planning** - Delegate to planner agent, create implementation plan
2. **Implementation** - Write clean, tested code following architectural patterns
3. **Testing** - Run comprehensive tests, no cheating allowed
4. **Code Review** - Review clean, tested code against standards
5. **Integration** - Ensure seamless integration, document changes
6. **Debugging** - Analyze issues, fix, re-test

### Development Rules

- **File Naming:** kebab-case, descriptive names
- **File Size:** Keep under 200 lines
- **Principles:** YAGNI, KISS, DRY
- **Quality:** No syntax errors, compilable code

## Available Skills

Specialized capabilities include:
- `ai-multimodal` - Vision analysis, transcription, OCR
- `context-engineering` - Token usage monitoring
- `sequential-thinking` - Step-by-step reasoning
- `docs-seeker` - Documentation lookup
- `researcher` - Technical research
- `planner` - Implementation planning
- `tester` - Test execution
- `code-reviewer` - Code quality review

## Governance Statistics

- 7 completed phases (100% progress)
- 153 passing tests
- 283% average time efficiency (2.83x faster than estimated)

## License

MIT
