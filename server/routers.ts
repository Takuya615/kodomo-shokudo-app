import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { ENV } from "./_core/env";
import { z } from "zod";
import {
  getSettings,
  updateSettings,
  getAllFoods,
  getFoodById,
  createFood,
  updateFood,
  deleteFood,
} from "./db";
import { storagePut } from "./storage";
import { nanoid } from "nanoid";
import { TRPCError } from "@trpc/server";

// Admin password verification middleware
const adminProcedure = publicProcedure.use(async ({ ctx, next }) => {
  const adminToken = ctx.req.headers["x-admin-token"] as string | undefined;
  if (!adminToken || adminToken !== ENV.adminPassword) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "管理者パスワードが正しくありません",
    });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // Admin authentication
  admin: router({
    login: publicProcedure
      .input(z.object({ password: z.string() }))
      .mutation(({ input }) => {
        if (input.password === ENV.adminPassword) {
          return { success: true, token: ENV.adminPassword };
        }
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "パスワードが正しくありません",
        });
      }),
  }),

  // Settings (public read, admin write)
  settings: router({
    get: publicProcedure.query(async () => {
      const s = await getSettings();
      if (!s) {
        return {
          id: 1,
          shopName: "こども食堂",
          location: "",
          ownerName: "",
          shopImageUrl: null,
          eventDate: null,
          nextEventDate: null,
          stampGoal: 10,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      }
      return s;
    }),
    update: adminProcedure
      .input(
        z.object({
          shopName: z.string().optional(),
          location: z.string().optional(),
          ownerName: z.string().optional(),
          shopImageUrl: z.string().nullable().optional(),
          nextEventDate: z.date().nullable().optional(),
          stampGoal: z.number().int().min(0).optional(),
        })
      )
      .mutation(async ({ input }) => {
        return updateSettings(input);
      }),
    uploadImage: adminProcedure
      .input(
        z.object({
          base64: z.string(),
          mimeType: z.string(),
        })
      )
      .mutation(async ({ input }) => {
        const ext = input.mimeType.split("/")[1] || "jpg";
        const key = `shop-images/${nanoid()}.${ext}`;
        const buffer = Buffer.from(input.base64, "base64");
        const { url } = await storagePut(key, buffer, input.mimeType);
        await updateSettings({ shopImageUrl: url });
        return { url };
      }),
  }),

  // Foods (public read, admin write)
  foods: router({
    list: publicProcedure.query(async () => {
      return getAllFoods();
    }),
    get: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return getFoodById(input.id);
      }),
    create: adminProcedure
      .input(
        z.object({
          name: z.string().min(1),
          quantity: z.number().int().min(0),
          price: z.number().int().min(0),
        })
      )
      .mutation(async ({ input }) => {
        return createFood(input);
      }),
    update: adminProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().min(1).optional(),
          quantity: z.number().int().min(0).optional(),
          price: z.number().int().min(0).optional(),
          imageUrl: z.string().nullable().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        return updateFood(id, data);
      }),
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return deleteFood(input.id);
      }),
    // Increment quantity by 1
    incrementQuantity: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const food = await getFoodById(input.id);
        if (!food) throw new TRPCError({ code: "NOT_FOUND", message: "食品が見つかりません" });
        return updateFood(input.id, { quantity: food.quantity + 1 });
      }),
    // Decrement quantity by 1 (min 0)
    decrementQuantity: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const food = await getFoodById(input.id);
        if (!food) throw new TRPCError({ code: "NOT_FOUND", message: "食品が見つかりません" });
        return updateFood(input.id, { quantity: Math.max(0, food.quantity - 1) });
      }),
    // Upload food image
    uploadImage: adminProcedure
      .input(
        z.object({
          id: z.number(),
          base64: z.string(),
          mimeType: z.string(),
        })
      )
      .mutation(async ({ input }) => {
        const ext = input.mimeType.split("/")[1] || "jpg";
        const key = `food-images/${nanoid()}.${ext}`;
        const buffer = Buffer.from(input.base64, "base64");
        const { url } = await storagePut(key, buffer, input.mimeType);
        return updateFood(input.id, { imageUrl: url });
      }),
  }),
});

export type AppRouter = typeof appRouter;
