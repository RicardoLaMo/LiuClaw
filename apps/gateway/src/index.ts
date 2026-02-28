import { readGatewayConfig } from "./config.js";
import { startGateway } from "./server.js";

async function main(): Promise<void> {
  const config = readGatewayConfig();
  await startGateway(config);
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exitCode = 1;
});
