import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface GeminiPlaywrightOptions {
  scriptPath?: string;
  geminiUrl?: string;
  timeoutMs?: number;
  profileDir?: string;
  maxBufferBytes?: number;
}

export class PlaywrightGeminiClient {
  private readonly scriptPath: string;
  private readonly geminiUrl: string;
  private readonly timeoutMs: number;
  private readonly profileDir?: string;
  private readonly maxBufferBytes: number;

  public constructor(options: GeminiPlaywrightOptions = {}) {
    this.scriptPath =
      options.scriptPath ?? path.resolve(process.cwd(), "scripts/run-gemini-playwright.mjs");
    this.geminiUrl = options.geminiUrl ?? "https://gemini.google.com/app";
    this.timeoutMs = options.timeoutMs ?? 120000;
    this.profileDir = options.profileDir;
    this.maxBufferBytes = options.maxBufferBytes ?? 10 * 1024 * 1024;
  }

  public async askQuestion(input: {
    prompt: string;
    question: string;
  }): Promise<{ answer: string; modelLabel: string }> {
    const payload = {
      prompt: input.prompt,
      question: input.question,
      geminiUrl: this.geminiUrl,
      timeoutMs: this.timeoutMs,
      profileDir: this.profileDir
    };

    const { stdout } = await execFileAsync("node", [this.scriptPath, JSON.stringify(payload)], {
      maxBuffer: this.maxBufferBytes
    });

    const parsed = JSON.parse(stdout) as { answer?: string; modelLabel?: string; error?: string };
    if (parsed.error) {
      throw new Error(parsed.error);
    }

    if (!parsed.answer) {
      throw new Error("Gemini automation returned empty answer");
    }

    return {
      answer: parsed.answer,
      modelLabel: parsed.modelLabel ?? "gemini-web"
    };
  }
}
