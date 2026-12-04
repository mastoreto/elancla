// Mirrors VIDEO_PLATFORM_CONTRACT_IDS in
// apps/api/src/core/platforms/videoPlatformContractIds/videoPlatformContractIds.ts (duplicated on
// purpose: the e2e project does not import the API). Under `APP_ENV=test` the API answers YouTube
// with recorded fixtures that only know these ids, and the seed (seed:e2e) points the church's
// `youtubeChannelId` at the recorded channel. Keep both in sync.
export const RECORDED_YOUTUBE = {
  publicVideoId: "Xr2hP9vKq1M",
  publicVideoTitle: "La fe que permanece | Serie Firmes en la tormenta",
  /** A second public upload of the channel: it stays suggested while the first one is loaded. */
  secondVideoId: "Sd7kJ4bTe-9",
  secondVideoTitle: "Esperanza en medio de la prueba",
  /** An older upload with its own recorded lookup: the podcast suite loads it, leaving the first two to the sermons. */
  olderVideoId: "Ab3dEf5GhIj",
  olderVideoTitle: "Gratitud",
  privateVideoId: "Pv8tR3nLw0Z",
  privateVideoTitle: "Reunión de líderes (privado)",
  missingVideoId: "Mi5sSiNg_42",
} as const;
