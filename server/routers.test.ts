import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the db module
vi.mock("./db", () => ({
  getSettings: vi.fn().mockResolvedValue({
    id: 1,
    shopName: "テスト食堂",
    location: "テスト場所",
    ownerName: "テスト太郎",
    shopImageUrl: null,
    eventDate: null,
    nextEventDate: null,
    stampGoal: 10,
    createdAt: new Date("2025-01-01"),
    updatedAt: new Date("2025-01-01"),
  }),
  updateSettings: vi.fn().mockResolvedValue({
    id: 1,
    shopName: "更新食堂",
    location: "更新場所",
    ownerName: "更新太郎",
    shopImageUrl: null,
    eventDate: null,
    nextEventDate: null,
    stampGoal: 15,
    createdAt: new Date("2025-01-01"),
    updatedAt: new Date("2025-01-01"),
  }),
  getAllFoods: vi.fn().mockResolvedValue([
    { id: 1, name: "カレー", quantity: 30, price: 0, createdAt: new Date(), updatedAt: new Date() },
    { id: 2, name: "おにぎり", quantity: 50, price: 100, createdAt: new Date(), updatedAt: new Date() },
  ]),
  getFoodById: vi.fn().mockResolvedValue({
    id: 1, name: "カレー", quantity: 30, price: 0, createdAt: new Date(), updatedAt: new Date(),
  }),
  createFood: vi.fn().mockResolvedValue({
    id: 3, name: "新メニュー", quantity: 20, price: 200, createdAt: new Date(), updatedAt: new Date(),
  }),
  updateFood: vi.fn().mockResolvedValue({
    id: 1, name: "カレー更新", quantity: 25, price: 0, createdAt: new Date(), updatedAt: new Date(),
  }),
  deleteFood: vi.fn().mockResolvedValue({ success: true }),
  upsertUser: vi.fn(),
  getUserByOpenId: vi.fn(),
}));

// Mock storage
vi.mock("./storage", () => ({
  storagePut: vi.fn().mockResolvedValue({ key: "test-key", url: "https://example.com/image.jpg" }),
}));

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

function createAdminContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: { "x-admin-token": "admin123" },
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

function createWrongAdminContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: { "x-admin-token": "wrong-password" },
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

describe("admin.login", () => {
  it("returns success with correct password", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.admin.login({ password: "admin123" });
    expect(result.success).toBe(true);
    expect(result.token).toBeDefined();
  });

  it("throws error with wrong password", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.admin.login({ password: "wrong" })).rejects.toThrow();
  });
});

describe("settings", () => {
  it("returns settings via public endpoint", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.settings.get();
    expect(result).toBeDefined();
    expect(result.shopName).toBe("テスト食堂");
    expect(result.stampGoal).toBe(10);
  });

  it("updates settings with valid admin token", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.settings.update({ shopName: "更新食堂", stampGoal: 15 });
    expect(result).toBeDefined();
  });

  it("rejects settings update without admin token", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.settings.update({ shopName: "不正更新" })
    ).rejects.toThrow();
  });

  it("rejects settings update with wrong admin token", async () => {
    const ctx = createWrongAdminContext();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.settings.update({ shopName: "不正更新" })
    ).rejects.toThrow();
  });
});

describe("foods", () => {
  it("lists foods via public endpoint", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.foods.list();
    expect(result).toHaveLength(2);
    expect(result[0].name).toBe("カレー");
  });

  it("creates food with admin token", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.foods.create({ name: "新メニュー", quantity: 20, price: 200 });
    expect(result).toBeDefined();
    expect(result?.name).toBe("新メニュー");
  });

  it("updates food with admin token", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.foods.update({ id: 1, name: "カレー更新", quantity: 25 });
    expect(result).toBeDefined();
  });

  it("deletes food with admin token", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.foods.delete({ id: 1 });
    expect(result).toEqual({ success: true });
  });

  it("rejects food creation without admin token", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.foods.create({ name: "不正追加", quantity: 10, price: 0 })
    ).rejects.toThrow();
  });
});
