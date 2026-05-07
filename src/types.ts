export type RepoType = "primary" | "dependency";

export interface Repository {
  url: string;
  type: RepoType;
}

export interface PointMultiplier {
  [repoType: string]: number;
}

export interface WaveConfig {
  programId: string;
  repositories: Repository[];
  pointMultiplier: PointMultiplier;
}

export interface ChildIssue {
  repoUrl: string;
  issueNumber: number;
  title: string;
  prUrl?: string;
  points: number;
}

export interface BountyWave {
  config: WaveConfig;
  issues: ChildIssue[];
  status: "open" | "closed";
}
