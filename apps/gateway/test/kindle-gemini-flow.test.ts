import { describe, expect, it } from "vitest";
import {
  type GeminiQuestionClient,
  type KindleLocationExtractor,
  KindleGeminiFlow
} from "../src/kindle-gemini-flow.js";

class FakeKindleExtractor implements KindleLocationExtractor {
  public calls: Array<{ bookTitle: string; location: number }> = [];

  public async extractByLocation(input: {
    bookTitle: string;
    location: number;
  }): Promise<{ excerpt: string }> {
    this.calls.push(input);
    return { excerpt: "Distraction is the enemy of deep work." };
  }
}

class FakeGeminiClient implements GeminiQuestionClient {
  public prompts: string[] = [];

  public async askQuestion(input: {
    prompt: string;
    question: string;
  }): Promise<{ answer: string; modelLabel: string }> {
    this.prompts.push(`${input.prompt}\nQ:${input.question}`);
    return {
      answer: "Focus blocks create cognitive intensity.",
      modelLabel: "gemini-web"
    };
  }
}

describe("KindleGeminiFlow", () => {
  it("extracts kindle text and asks Gemini with the provided question", async () => {
    const kindle = new FakeKindleExtractor();
    const gemini = new FakeGeminiClient();

    const flow = new KindleGeminiFlow({
      kindleExtractor: kindle,
      geminiClient: gemini
    });

    const result = await flow.run({
      bookTitle: "Deep Work",
      location: 1287,
      question: "What is the actionable takeaway?"
    });

    expect(kindle.calls).toHaveLength(1);
    expect(kindle.calls[0]).toEqual({ bookTitle: "Deep Work", location: 1287 });

    expect(gemini.prompts).toHaveLength(1);
    expect(gemini.prompts[0]).toContain("Distraction is the enemy");
    expect(gemini.prompts[0]).toContain("actionable takeaway");

    expect(result.answer).toContain("Focus blocks");
    expect(result.modelLabel).toBe("gemini-web");
  });
});
