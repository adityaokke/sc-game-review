/** Runtime configuration, read from the environment with local-friendly defaults. */
export interface Config {
  readonly port: number;
  readonly host: string;
  /** Origin allowed to call the API. The frontend dev server by default. */
  readonly corsOrigin: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return {
    port: Number(env['PORT'] ?? 3000),
    // 0.0.0.0 so the port is reachable when the process runs in a container.
    host: env['HOST'] ?? '0.0.0.0',
    corsOrigin: env['CORS_ORIGIN'] ?? 'http://localhost:5173',
  };
}
