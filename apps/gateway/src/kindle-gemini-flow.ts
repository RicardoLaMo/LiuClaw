export interface KindleLocationExtractor {
  extractByLocation(input: {
    bookTitle: string;
    location: number;
  }): Promise<{ excerpt: string }>;
}

export interface GeminiQuestionClient {
  askQuestion(input: {
    prompt: string;
    question: string;
  }): Promise<{ answer: string; modelLabel: string }>;
}

export interface KindleGeminiFlowOptions {
  kindleExtractor: KindleLocationExtractor;
  geminiClient: GeminiQuestionClient;
}

export interface KindleGeminiRunInput {
  bookTitle: string;
  location: number;
  question: string;
}

export interface KindleGeminiRunResult {
  excerpt: string;
  answer: string;
  modelLabel: string;
  prompt: string;
}

export class KindleGeminiFlow {
  private readonly kindleExtractor: KindleLocationExtractor;
  private readonly geminiClient: GeminiQuestionClient;

  public constructor(options: KindleGeminiFlowOptions) {
    this.kindleExtractor = options.kindleExtractor;
    this.geminiClient = options.geminiClient;
  }

  public async run(input: KindleGeminiRunInput): Promise<KindleGeminiRunResult> {
    const extracted = await this.kindleExtractor.extractByLocation({
      bookTitle: input.bookTitle,
      location: input.location
    });

    const prompt = [
      `You are answering a question about a Kindle excerpt.`,
      `Book title: ${input.bookTitle}`,
      `Location: ${input.location}`,
      `Excerpt:\n${extracted.excerpt}`,
      `Question: ${input.question}`,
      `Respond directly and keep the answer grounded in the excerpt.`
    ].join("\n\n");

    const answer = await this.geminiClient.askQuestion({
      prompt,
      question: input.question
    });

    return {
      excerpt: extracted.excerpt,
      answer: answer.answer,
      modelLabel: answer.modelLabel,
      prompt
    };
  }
}
