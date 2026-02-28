import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface KindleExtractorOptions {
  settleDelaySeconds?: number;
  maxBufferBytes?: number;
}

export class AppleScriptKindleExtractor {
  private readonly settleDelaySeconds: number;
  private readonly maxBufferBytes: number;

  public constructor(options: KindleExtractorOptions = {}) {
    this.settleDelaySeconds = options.settleDelaySeconds ?? 0.8;
    this.maxBufferBytes = options.maxBufferBytes ?? 5 * 1024 * 1024;
  }

  public async extractByLocation(input: {
    bookTitle: string;
    location: number;
  }): Promise<{ excerpt: string }> {
    if (process.platform !== "darwin") {
      throw new Error("Kindle automation is only supported on macOS");
    }

    const script = `
on run argv
  set bookTitle to item 1 of argv
  set locNumber to item 2 of argv
  set settleDelay to (item 3 of argv) as real

  tell application "Kindle" to activate
  delay settleDelay

  tell application "System Events"
    tell process "Kindle"
      set frontmost to true

      -- Attempt library focus + title search first.
      keystroke "l" using {command down, shift down}
      delay 0.3
      keystroke "f" using command down
      delay 0.2
      keystroke bookTitle
      key code 36
      delay 1.0

      -- Jump to location in the opened book.
      keystroke "l" using command down
      delay 0.2
      keystroke locNumber
      key code 36
      delay 0.9

      -- Copy currently visible section.
      keystroke "a" using command down
      delay 0.1
      keystroke "c" using command down
    end tell
  end tell

  delay 0.2
  set copiedText to do shell script "pbpaste"
  return copiedText
end run
`;

    const { stdout } = await execFileAsync(
      "osascript",
      [
        "-e",
        script,
        input.bookTitle,
        String(input.location),
        String(this.settleDelaySeconds)
      ],
      {
        maxBuffer: this.maxBufferBytes
      }
    );

    const excerpt = stdout.trim();
    if (!excerpt) {
      throw new Error(
        "Kindle automation copied empty text. Verify Kindle focus, location, and copy permissions."
      );
    }

    return { excerpt };
  }
}
