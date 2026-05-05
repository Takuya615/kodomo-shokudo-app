/**
 * Vercel serverless entry: Express serves `/api/trpc` and the built SPA.
 * (Local dev uses `server/_core/index.ts` with Vite middleware instead.)
 */
import "dotenv/config";
import { createHttpApp } from "../server/httpApp";
import { serveStatic } from "../server/_core/vite";

const app = createHttpApp();
serveStatic(app);

export const config = {
  maxDuration: 60,
};

export default app;
