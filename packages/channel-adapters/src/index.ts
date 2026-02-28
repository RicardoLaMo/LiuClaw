export interface ChannelMessage {
  channel: string;
  peerId: string;
  text: string;
}

export interface ChannelAdapter {
  name: string;
  send(message: ChannelMessage): Promise<void>;
}

export class InMemoryChannelRegistry {
  private readonly adapters = new Map<string, ChannelAdapter>();

  public register(adapter: ChannelAdapter): void {
    this.adapters.set(adapter.name, adapter);
  }

  public get(name: string): ChannelAdapter | undefined {
    return this.adapters.get(name);
  }

  public list(): string[] {
    return [...this.adapters.keys()];
  }
}

export * from "./apple-notes.js";
export * from "./kindle-automation.js";
export * from "./gemini-playwright.js";
