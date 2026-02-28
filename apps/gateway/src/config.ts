export interface GatewayConfig {
  host: string;
  port: number;
  token?: string;
  defaultModel: string;
}

export function readGatewayConfig(): GatewayConfig {
  return {
    host: process.env.LIUCLAW_GATEWAY_HOST ?? "127.0.0.1",
    port: Number(process.env.LIUCLAW_GATEWAY_PORT ?? 18789),
    token: process.env.LIUCLAW_GATEWAY_TOKEN,
    defaultModel: process.env.LIUCLAW_DEFAULT_MODEL ?? "claude-sonnet-4"
  };
}
