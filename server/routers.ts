import { systemRouter } from "./_core/systemRouter";
import { passwordAdminProcedure } from "./_core/passwordAdminProcedure";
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

const adminProcedure = passwordAdminProcedure;

export const appRouter = router({
  system: systemRouter,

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
    incrementQuantity: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const food = await getFoodById(input.id);
        if (!food)
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "食品が見つかりません",
          });
        return updateFood(input.id, { quantity: food.quantity + 1 });
      }),
    decrementQuantity: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const food = await getFoodById(input.id);
        if (!food)
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "食品が見つかりません",
          });
        return updateFood(input.id, { quantity: Math.max(0, food.quantity - 1) });
      }),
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
