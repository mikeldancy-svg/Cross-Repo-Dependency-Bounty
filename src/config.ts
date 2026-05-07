import { WaveConfig } from "./types";

export const waveConfig: WaveConfig = {
  programId: "CORE_SDK_STABILITY",
  repositories: [
    { url: "github.com/my-org/sdk", type: "primary" },
    { url: "github.com/external/lib-dep", type: "dependency" },
  ],
  pointMultiplier: { dependency: 1.5 },
};
