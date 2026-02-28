import { extractSessionIdFromTitle, stripNoteFormatting } from "@liuclaw/channel-adapters";

export interface InboundNotesCommandInput {
  noteId: string;
  title: string;
  body: string;
}

export interface PlainPromptCommand {
  kind: "plain_prompt";
  sessionId: string;
  prompt: string;
}

export interface KindleToGeminiCommand {
  kind: "kindle_to_gemini";
  sessionId: string;
  bookTitle: string;
  location: number;
  question: string;
}

export type ParsedNotesCommand = PlainPromptCommand | KindleToGeminiCommand;

function parseSubjectFromTitle(title: string): string {
  const delimiter = title.indexOf(":");
  if (delimiter < 0) {
    return "";
  }

  return title.slice(delimiter + 1).trim().toLowerCase();
}

function parseStructuredFields(text: string): Map<string, string> {
  const fields = new Map<string, string>();

  for (const line of text.split("\n")) {
    const delimiter = line.indexOf(":");
    if (delimiter <= 0) {
      continue;
    }

    const key = line.slice(0, delimiter).trim().toLowerCase();
    const value = line.slice(delimiter + 1).trim();
    if (key && value) {
      fields.set(key, value);
    }
  }

  return fields;
}

function parseRequiredLocation(rawLocation: string | undefined): number {
  if (!rawLocation) {
    throw new Error("kindle-to-gemini command is missing required field: location");
  }

  const parsed = Number(rawLocation);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error("kindle-to-gemini location must be a positive integer");
  }

  return parsed;
}

export function parseInboundNotesCommand(input: InboundNotesCommandInput): ParsedNotesCommand {
  const sessionId = extractSessionIdFromTitle(input.title, input.noteId);
  const normalizedBody = stripNoteFormatting(input.body);
  const subject = parseSubjectFromTitle(input.title);

  if (subject === "kindle-to-gemini") {
    const fields = parseStructuredFields(normalizedBody);
    const bookTitle = fields.get("book_title")?.trim();
    const question = fields.get("question")?.trim();

    if (!bookTitle) {
      throw new Error("kindle-to-gemini command is missing required field: book_title");
    }

    if (!question) {
      throw new Error("kindle-to-gemini command is missing required field: question");
    }

    return {
      kind: "kindle_to_gemini",
      sessionId,
      bookTitle,
      location: parseRequiredLocation(fields.get("location")),
      question
    };
  }

  return {
    kind: "plain_prompt",
    sessionId,
    prompt: normalizedBody
  };
}
