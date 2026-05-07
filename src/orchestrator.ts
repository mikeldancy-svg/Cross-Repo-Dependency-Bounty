import { BountyWave, WaveConfig } from "./types";
import { MultiRepoScoping } from "./scoping";

export class BountyWaveOrchestrator {
  private scoping: MultiRepoScoping;

  constructor(githubToken: string) {
    this.scoping = new MultiRepoScoping(githubToken);
  }

  async openWave(config: WaveConfig): Promise<BountyWave> {
    const issues = await this.scoping.scopeAll(config);
    return { config, issues, status: "open" };
  }

  closeWave(wave: BountyWave): BountyWave {
    return { ...wave, status: "closed" };
  }

  summarize(wave: BountyWave): void {
    console.log(`Wave: ${wave.config.programId} [${wave.status}]`);
    console.log(`Total issues: ${wave.issues.length}`);
    for (const issue of wave.issues) {
      console.log(`  [${issue.repoUrl}] #${issue.issueNumber} — ${issue.title} (${issue.points} pts)`);
    }
  }
}
