# Token Tracking System Analysis

## Architecture Overview

### Core Components

1. **usage-context-awareness.cjs** - Token data fetcher and cache writer
   - Fetches from Anthropic OAuth API: `https://api.anthropic.com/api/oauth/usage`
   - Runs on hooks: UserPromptSubmit and PostToolUse
   - Throttled: 1 min for prompts, 5 mins for tool use

2. **Cache System**
   - Location: `/tmp/ck-usage-limits-cache.json` (cross-platform temp dir)
   - TTL: 60 seconds for cache validity
   - Structure: `{timestamp, status, data}`

3. **context-builder.cjs** - Cache reader for context injection
   - Reads cache for LLM context injection
   - 5-minute validity for injection (vs 60s for cache)
   - Adds Usage Limits section to prompt context

4. **statusline.cjs** - Cache reader for UI display
   - Displays usage in statusline
   - Shows 5h and 7d utilization with time to reset
   - Warning levels: 70% (WARNING), 90% (CRITICAL)

## Token Tracking Flow

```mermaid
graph TD
    A[User Prompt/Tool Use] --> B{Should Fetch?}
    B -->|Within throttle| C[Skip]
    B -->|Outside throttle| D[Get Credentials]

    D --> E{macOS?}
    E -->|Yes| F[Try Keychain]
    E -->|No/ Fail| G[Read .credentials.json]
    F --> H{Success?}
    H -->|No| G
    H -->|Yes| I[Fetch OAuth API]

    I --> J{API Success?}
    J -->|Yes| K[Write Cache: available]
    J -->|No| L[Write Cache: unavailable]

    K --> M[statusline.cjs reads]
    L --> N[statusline shows N/A]
    K --> O[context-builder.cjs reads]

    M --> P[Display in UI]
    O --> Q[Inject into LLM context]
```

## Cache Lifecycle

1. **Write Trigger**:
   - UserPromptSubmit hook (every 1 min if needed)
   - PostToolUse hook (every 5 min if needed)

2. **Cache Structure**:
   ```json
   {
     "timestamp": 1739123456789,
     "status": "available|unavailable",
     "data": {
       "five_hour": {
         "utilization": 0.38,
         "resets_at": "2025-02-09T20:00:00Z"
       },
       "seven_day": {
         "utilization": 0.25
       }
     }
   }
   ```

3. **Read Points**:
   - statusline: 60s TTL (fresh data)
   - context-builder: 300s TTL (5 min, to reduce API calls)

## API Integration

### Anthropic OAuth API
- **Endpoint**: `GET https://api.anthropic.com/api/oauth/usage`
- **Headers**:
  - `Authorization: Bearer <token>`
  - `anthropic-beta: oauth-2025-04-20`
  - `User-Agent: claudekit-engineer/1.0`

### Credential Retrieval
1. **macOS Keychain**: `security find-generic-password -s "Claude Code-credentials"`
2. **File Fallback**: `~/.claude/.credentials.json`
3. **Field**: `claudeAiOauth.accessToken`

## Current Visibility

### Agents/Components Seeing Token Data:
1. **statusline.cjs** - All users can see usage in UI
2. **context-builder.cjs** - Injects into LLM context for decision making
3. **Main Claude session** - Via context injection

### Not Seeing Token Data:
- Individual subagents (no direct access)
- Hooks other than usage-context-awareness
- External scripts/tools

## Extension Points for Accountant Role

### 1. New Hook: token-accountant.cjs
- **Triggers**: PostToolUse (after token-consuming operations)
- **Purpose**: Track per-agent, per-session token usage
- **Location**: `.claude/hooks/token-accountant.cjs`

### 2. Cache Enhancement
Add to cache structure:
```json
{
  "timestamp": 1739123456789,
  "status": "available",
  "data": {
    // ... existing fields
    "accounting": {
      "sessions": {
        "session-123": {
          "agent": "planner",
          "tokensUsed": 15420,
          "cost": 0.0771,
          "timestamp": 1739123456789
        }
      },
      "daily": {
        "2025-02-09": {
          "totalTokens": 125000,
          "totalCost": 0.625,
          "agents": {
            "planner": 45000,
            "researcher": 38000,
            "implementer": 42000
          }
        }
      }
    }
  }
}
```

### 3. Integration Points

#### A. Hook System Integration
```javascript
// In .claude/hooks/lib/ck-config-utils.cjs DEFAULT_CONFIG
hooks: {
  // ... existing hooks
  'token-accountant': true
}
```

#### B. Context Injection
```javascript
// In context-builder.cjs buildUsageSection()
function buildAccountingSection() {
  const accounting = readAccountingCache();
  if (!accounting) return [];

  // Add per-agent usage display
}
```

#### C. Statusline Enhancement
```javascript
// In statusline.cjs
function renderAccountingLine(ctx) {
  // Show agent-specific usage when Accountant role active
}
```

### 4. Agent-Specific Tracking

#### Session Context Files
- Path: `/tmp/ck-accounting-{sessionId}.json`
- Updated by: token-accountant.cjs
- Read by: Subagents via context injection

#### Hook Communication
- usage-context-awareness.cjs → token-accountant.cjs (via cache)
- token-accountant.cjs → context-builder.cjs (via extended cache)
- token-accountant.cjs → statusline.cjs (via cache or temp files)

## Implementation Strategy

### Phase 1: Create token-accountant.cjs
1. Hook into PostToolUse events
2. Parse tool usage from event data
3. Update accounting cache

### Phase 2: Extend Cache Structure
1. Add accounting fields to cache
2. Migrate existing cache format gracefully
3. Ensure backward compatibility

### Phase 3: UI Integration
1. Add accounting section to context-builder
2. Display agent-specific usage in statusline
3. Create accounting reports

### Phase 4: Agent Integration
1. Inject accounting context into subagents
2. Enable self-monitoring of token usage
3. Implement budget controls

## Code File Paths for Integration

### Core Files
- `/Users/february10/Documents/agents/.claude/hooks/usage-context-awareness.cjs`
- `/Users/february10/Documents/agents/.claude/hooks/lib/context-builder.cjs`
- `/Users/february10/Documents/agents/.claude/statusline.cjs`
- `/Users/february10/Documents/agents/.claude/hooks/lib/ck-config-utils.cjs`

### New Files to Create
- `/Users/february10/Documents/agents/.claude/hooks/token-accountant.cjs`
- `/Users/february10/Documents/agents/.claude/hooks/lib/accounting-utils.cjs`

### Cache Files
- `/tmp/ck-usage-limits-cache.json` (existing)
- `/tmp/ck-accounting-{sessionId}.json` (new)

## Unresolved Questions

1. **Per-Tool Token Costs**: How to accurately calculate tokens consumed by each tool?
2. **Agent Identification**: How to reliably identify which agent initiated a tool call?
3. **Session Continuity**: How to track token usage across agent chains?
4. **Budget Enforcement**: At what point should Accountant block or throttle further agent spawns?
5. **Historical Data**: How long to retain accounting data? Daily/monthly aggregation?
6. **Multi-User Support**: How to isolate accounting data per user/workspace?