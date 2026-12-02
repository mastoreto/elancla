import { describe, expect, test } from "bun:test";
import { describePodcastFailure } from "./describePodcastFailure";

function problem(status: number, code: string): Response {
  return new Response(JSON.stringify({ code }), { status });
}

describe("describePodcastFailure", () => {
  test("tells the show conflicts apart", async () => {
    expect(await describePodcastFailure(problem(409, "stale_version"))).toContain("Recarga");
    expect(await describePodcastFailure(problem(409, "slug_taken"))).toContain("slug");
    expect(await describePodcastFailure(problem(409, "show_in_use"))).toContain("episodios");
    expect(await describePodcastFailure(problem(400, "invalid_host"))).toContain("conductora");
  });

  test("tells the episode conflicts apart", async () => {
    expect(await describePodcastFailure(problem(409, "link_already_used"))).toContain("enlace");
    expect(await describePodcastFailure(problem(409, "episode_live"))).toContain("publicado");
  });

  test("the video platform codes fall back to the editorial messages", async () => {
    expect(await describePodcastFailure(problem(409, "video_already_linked"))).toContain("video");
    expect(await describePodcastFailure(problem(404, "video_not_found"))).toContain("YouTube");
    expect(await describePodcastFailure(problem(400, "invalid_show"))).toContain("programa");
  });

  test("an unknown code or a body that is not JSON falls back to the status message", async () => {
    expect(await describePodcastFailure(problem(403, "forbidden"))).toContain("rol");
    expect(await describePodcastFailure(new Response("nope", { status: 500 }))).toContain(
      "No se pudo",
    );
    expect(await describePodcastFailure(new Response("nope", { status: 409 }))).toContain(
      "conflicto",
    );
  });
});
