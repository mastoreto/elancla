// Kept apart from the suite on purpose: the suite imports `bun:test`, and these ids are also
// needed by the recorded-response fetch that ships in the app bundle when `APP_ENV=test`.
/**
 * The ids a backend must know about for the suite to run. A recorded-response adapter test serves
 * exactly these; a live check would need a channel that has them.
 */
export const VIDEO_PLATFORM_CONTRACT_IDS = {
  publicVideoId: "Xr2hP9vKq1M",
  /** A second public video, to prove batches keep the order asked for. */
  secondVideoId: "Sd7kJ4bTe-9",
  privateVideoId: "Pv8tR3nLw0Z",
  missingVideoId: "Mi5sSiNg_42",
  playlistId: "PLm4Zk8Qe2Vt7Hn0Ba5Rw3Ys6Ju9Cd1Fg",
  missingPlaylistId: "PLz9Yx8Wv7Ut6Ss5Rr4Qq3Pp2Oo1Nn0Mm",
  /**
   * `playlistId` as listed by `listPlaylistVideos`: public videos in playlist order, served in two
   * pages (a private video sits in the first one).
   */
  playlistVideoIds: [
    "Xr2hP9vKq1M",
    "Sd7kJ4bTe-9",
    "Ab3dEf5GhIj",
    "Qw8nBv3Cx6A",
  ],
  /**
   * The playlists `offlineChannelId` has, in the order listed (two pages); the first one is
   * `playlistId`.
   */
  channelPlaylistIds: [
    "PLm4Zk8Qe2Vt7Hn0Ba5Rw3Ys6Ju9Cd1Fg",
    "PLb7Nn2Kd5Xs8Fq1Hj4Lm6Pw9Rt0Vy3Za",
    "PLc2Wq5Er8Ty1Ui4Op7As0Df3Gh6Jk9Lz",
  ],
  /** A channel with a stream on air. */
  liveChannelId: "UCl1veCh4nnelAbcDefGhiJk",
  /** A channel with uploads (one of them private) and nothing on air. */
  offlineChannelId: "UCqQ0ff1ineCh4nnelXyZ_93",
} as const;
