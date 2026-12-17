import { describe, expect, it } from "vitest";
import { youtubeId } from "./youtube";

describe("youtubeId", () => {
  it("reads every usual link shape", () => {
    for (const link of [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s",
      "https://youtu.be/dQw4w9WgXcQ?si=abc",
      "youtube.com/shorts/dQw4w9WgXcQ",
      "https://m.youtube.com/live/dQw4w9WgXcQ",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
      "dQw4w9WgXcQ",
    ])
      expect(youtubeId(link), link).toBe("dQw4w9WgXcQ");
  });
  it("rejects channels, other sites and junk", () => {
    for (const link of ["", "https://www.youtube.com/@whiskers_club", "https://vimeo.com/123456789", "not a link"])
      expect(youtubeId(link), link).toBeNull();
  });
});
