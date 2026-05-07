import { waveConfig } from "./config";
import { BountyWaveOrchestrator } from "./orchestrator";

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("GITHUB_TOKEN env var is required");

  const orchestrator = new BountyWaveOrchestrator(token);

  const wave = await orchestrator.openWave(waveConfig);
  orchestrator.summarize(wave);

  const closed = orchestrator.closeWave(wave);
  console.log(`\nWave closed. Status: ${closed.status}`);
}

main().catch(console.error);
