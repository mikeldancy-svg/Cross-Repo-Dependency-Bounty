# Dependency Bounty Wave

> Strengthen your supply chain by rewarding developers who fix the libraries you rely on.

Open-source projects are only as stable as their dependencies. **Dependency Bounty Wave** lets a primary repository (e.g. a Web3 SDK) sponsor bounty waves that extend into its upstream dependencies — incentivising the broader ecosystem to fix bugs that affect your project, not just your own codebase.

---

## Table of Contents

- [How It Works](#how-it-works)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Core Concepts](#core-concepts)
- [Code Snippets](#code-snippets)
- [Getting Started](#getting-started)
- [Configuration Reference](#configuration-reference)

---

## How It Works

1. A **Parent Wave** is opened against a primary repository (e.g. `my-org/sdk`).
2. The wave is configured with one or more **dependency repositories** (e.g. `external/elliptic-curve-lib`).
3. The **Multi-Repo Scoping API** queries GitHub for open issues across all configured repos.
4. Each issue is assigned a **point value**. Issues in dependency repos receive a `1.5×` multiplier to incentivise fixing upstream bugs.
5. Contributors submit PRs to fix the issues. When a wave is closed, the orchestrator produces a final summary of resolved issues and awarded points.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      BountyWave                         │
│                                                         │
│   ┌─────────────────┐       ┌──────────────────────┐   │
│   │  Primary Repo   │       │  Dependency Repo(s)  │   │
│   │  my-org/sdk     │       │  external/lib-dep    │   │
│   │  (1× points)    │       │  (1.5× points)       │   │
│   └────────┬────────┘       └──────────┬───────────┘   │
│            │                           │                │
│            └──────────┬────────────────┘                │
│                       ▼                                 │
│           ┌───────────────────────┐                     │
│           │   MultiRepoScoping    │                     │
│           │  (GitHub API / Octokit)│                    │
│           └───────────┬───────────┘                     │
│                       ▼                                 │
│           ┌───────────────────────┐                     │
│           │ BountyWaveOrchestrator│                     │
│           │  open / close /       │                     │
│           │  summarize            │                     │
│           └───────────────────────┘                     │
└─────────────────────────────────────────────────────────┘
```

- **Parent Wave** — the funding source; tied to a primary repository.
- **Child Issues** — open issues discovered in dependency repos, automatically scored with the configured multiplier.
- **Multi-Repo Scoping** — uses the GitHub REST API (via Octokit) to fetch issues across different GitHub organisations.
- **Orchestrator** — manages wave lifecycle: open → summarize → close.

---

## Project Structure

```
├── package.json
├── tsconfig.json
└── src/
    ├── types.ts        # Core interfaces: WaveConfig, Repository, ChildIssue, BountyWave
    ├── config.ts       # Default wave configuration
    ├── scoping.ts      # MultiRepoScoping — fetches issues via GitHub API
    ├── orchestrator.ts # BountyWaveOrchestrator — open/close/summarize waves
    └── index.ts        # Entry point
```

---

## Core Concepts

### WaveConfig

Defines the program, which repositories are in scope, and the point multipliers per repo type.

```typescript
interface WaveConfig {
  programId: string;           // Unique identifier for the bounty program
  repositories: Repository[];  // Primary + dependency repos in scope
  pointMultiplier: {           // Multiplier applied to base points per repo type
    [repoType: string]: number;
  };
}
```

### ChildIssue

Represents a single open issue discovered during scoping, with its calculated point value.

```typescript
interface ChildIssue {
  repoUrl: string;      // Source repository
  issueNumber: number;  // GitHub issue number
  title: string;        // Issue title
  prUrl?: string;       // Linked PR, if one exists
  points: number;       // Base points × multiplier
}
```

### BountyWave

The top-level object that ties a config to its discovered issues and tracks lifecycle status.

```typescript
interface BountyWave {
  config: WaveConfig;
  issues: ChildIssue[];
  status: "open" | "closed";
}
```

---

## Code Snippets

### 1. Defining a Wave Config

```typescript
// src/config.ts
import { WaveConfig } from "./types";

export const waveConfig: WaveConfig = {
  programId: "CORE_SDK_STABILITY",
  repositories: [
    { url: "github.com/my-org/sdk", type: "primary" },
    { url: "github.com/external/lib-dep", type: "dependency" },
  ],
  pointMultiplier: { dependency: 1.5 }, // 50% bonus for fixing upstream bugs
};
```

### 2. Scoping Issues Across Repos

`MultiRepoScoping` queries GitHub for open issues in every configured repository and applies the correct point multiplier based on repo type.

```typescript
// src/scoping.ts
const scoping = new MultiRepoScoping(process.env.GITHUB_TOKEN!);

// Fetch issues from a single dependency repo with 1.5× multiplier
const issues = await scoping.fetchIssues(
  { url: "github.com/external/lib-dep", type: "dependency" },
  1.5
);
// → [{ issueNumber: 42, title: "Fix scalar overflow", points: 15, ... }]

// Or scope all repos defined in the wave config at once
const allIssues = await scoping.scopeAll(waveConfig);
```

### 3. Running the Orchestrator

```typescript
// src/orchestrator.ts
const orchestrator = new BountyWaveOrchestrator(process.env.GITHUB_TOKEN!);

// Open a wave — fetches all in-scope issues
const wave = await orchestrator.openWave(waveConfig);

// Print a summary to stdout
orchestrator.summarize(wave);
// Wave: CORE_SDK_STABILITY [open]
// Total issues: 7
//   [github.com/my-org/sdk] #12 — Improve error handling (10 pts)
//   [github.com/external/lib-dep] #42 — Fix scalar overflow (15 pts)
//   ...

// Close the wave when the funding period ends
const closed = orchestrator.closeWave(wave);
```

---

## Getting Started

**Prerequisites:** Node.js ≥ 18, a GitHub personal access token with `repo` read scope.

```bash
# 1. Install dependencies
npm install

# 2. Run in development mode
GITHUB_TOKEN=your_token npm run dev

# 3. Build for production
npm run build
npm start
```

Update `src/config.ts` to point at your own repositories before running:

```typescript
repositories: [
  { url: "github.com/your-org/your-sdk", type: "primary" },
  { url: "github.com/upstream-org/their-lib", type: "dependency" },
],
```

---

## Configuration Reference

| Field | Type | Description |
|---|---|---|
| `programId` | `string` | Unique identifier for the bounty program |
| `repositories` | `Repository[]` | List of repos in scope (`primary` or `dependency`) |
| `pointMultiplier` | `object` | Per-type multiplier applied to the base point value (default base: `10`) |

**Repo types:**

| Type | Default Multiplier | Description |
|---|---|---|
| `primary` | `1×` | The main repository funding the wave |
| `dependency` | `1.5×` | Upstream dependency repos — higher reward to incentivise ecosystem fixes |
