import { Octokit } from "@octokit/rest";
import { Repository, ChildIssue, WaveConfig } from "./types";

export class MultiRepoScoping {
  private octokit: Octokit;

  constructor(githubToken: string) {
    this.octokit = new Octokit({ auth: githubToken });
  }

  /** Parse "github.com/owner/repo" → { owner, repo } */
  private parseRepo(url: string): { owner: string; repo: string } {
    const [, owner, repo] = url.replace("github.com/", "").split("/");
    return { owner, repo };
  }

  /** Fetch open issues with linked PRs for a single repo */
  async fetchIssues(repository: Repository, multiplier: number): Promise<ChildIssue[]> {
    const { owner, repo } = this.parseRepo(repository.url);
    const { data: issues } = await this.octokit.issues.listForRepo({
      owner,
      repo,
      state: "open",
    });

    return issues.map((issue) => ({
      repoUrl: repository.url,
      issueNumber: issue.number,
      title: issue.title,
      prUrl: issue.pull_request?.html_url,
      points: 10 * multiplier,
    }));
  }

  /** Fetch issues across all repos in the wave config */
  async scopeAll(config: WaveConfig): Promise<ChildIssue[]> {
    const results = await Promise.all(
      config.repositories.map((repo) => {
        const multiplier = config.pointMultiplier[repo.type] ?? 1;
        return this.fetchIssues(repo, multiplier);
      })
    );
    return results.flat();
  }
}
