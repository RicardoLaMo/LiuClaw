import { describe, expect, it } from "vitest";
import {
  buildProcessedMarker,
  extractSessionIdFromTitle,
  hasProcessedMarker
} from "../src/apple-notes.js";

describe("apple notes helpers", () => {
  it("extracts session id from title prefix", () => {
    expect(extractSessionIdFromTitle("sprint42: weekly planning", "note-id-1")).toBe(
      "sprint42"
    );
  });

  it("falls back to note id when title does not include delimiter", () => {
    expect(extractSessionIdFromTitle("quick thought", "note-id-2")).toBe("note-id-2");
  });

  it("detects processed marker by run id", () => {
    const marker = buildProcessedMarker("run_abc");
    const body = `content\n${marker}\n`;
    expect(hasProcessedMarker(body)).toBe(true);
  });

  it("returns false when note body is unprocessed", () => {
    expect(hasProcessedMarker("no marker here")).toBe(false);
  });
});
