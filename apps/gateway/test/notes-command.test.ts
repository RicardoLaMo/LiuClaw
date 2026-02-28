import { describe, expect, it } from "vitest";
import { parseInboundNotesCommand } from "../src/notes-command.js";

describe("parseInboundNotesCommand", () => {
  it("parses kindle-to-gemini command with structured fields", () => {
    const parsed = parseInboundNotesCommand({
      noteId: "n1",
      title: "session-42: kindle-to-gemini",
      body:
        "book_title: Deep Work\n" +
        "location: 1287\n" +
        "question: Summarize the key argument in three bullet points."
    });

    expect(parsed.kind).toBe("kindle_to_gemini");
    if (parsed.kind !== "kindle_to_gemini") {
      throw new Error("unexpected command kind");
    }

    expect(parsed.sessionId).toBe("session-42");
    expect(parsed.bookTitle).toBe("Deep Work");
    expect(parsed.location).toBe(1287);
    expect(parsed.question).toContain("Summarize");
  });

  it("throws for missing required kindle-to-gemini fields", () => {
    expect(() =>
      parseInboundNotesCommand({
        noteId: "n2",
        title: "session-43: kindle-to-gemini",
        body: "book_title: Deep Work\nquestion: What is the core idea?"
      })
    ).toThrow(/location/i);
  });

  it("falls back to plain prompt for non-command notes", () => {
    const parsed = parseInboundNotesCommand({
      noteId: "n3",
      title: "session-44: brainstorm",
      body: "Help me break this project into milestones."
    });

    expect(parsed.kind).toBe("plain_prompt");
    if (parsed.kind !== "plain_prompt") {
      throw new Error("unexpected command kind");
    }

    expect(parsed.sessionId).toBe("session-44");
    expect(parsed.prompt).toContain("milestones");
  });
});
