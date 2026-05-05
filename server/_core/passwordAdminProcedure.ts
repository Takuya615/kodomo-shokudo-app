import { TRPCError } from "@trpc/server";
import { ENV } from "./env";
import { publicProcedure } from "./trpc";

/** Shared secret via `x-admin-token` header (no end-user accounts). */
export const passwordAdminProcedure = publicProcedure.use(
  async ({ ctx, next }) => {
    const adminToken = ctx.req.headers["x-admin-token"] as string | undefined;
    if (!adminToken || adminToken !== ENV.adminPassword) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "管理者パスワードが正しくありません",
      });
    }
    return next({ ctx });
  }
);
