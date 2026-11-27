for (const file of [".env", "../../.env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // env file is optional when variables are injected (Docker, Vercel)
  }
}

export {};
