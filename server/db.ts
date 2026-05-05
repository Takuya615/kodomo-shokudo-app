import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import {
  settings,
  foods,
  type InsertSettings,
  type InsertFood,
} from "../drizzle/schema";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      const client = postgres(process.env.DATABASE_URL);
      _db = drizzle(client);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function getSettings() {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updateSettings(
  data: Partial<Omit<InsertSettings, "id" | "createdAt" | "updatedAt">>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(settings).set(data).where(eq(settings.id, 1));
  return getSettings();
}

export async function getAllFoods() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(foods).orderBy(foods.createdAt);
}

export async function getFoodById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(foods).where(eq(foods.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createFood(data: Omit<InsertFood, "id" | "createdAt" | "updatedAt">) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(foods).values(data).returning();
  return result.length > 0 ? result[0] : null;
}

export async function updateFood(
  id: number,
  data: Partial<Omit<InsertFood, "id" | "createdAt" | "updatedAt">>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(foods).set(data).where(eq(foods.id, id));
  return getFoodById(id);
}

export async function deleteFood(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(foods).where(eq(foods.id, id));
  return { success: true };
}
