import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export const DAILY_FREE_LIMIT = 20;

export type UserUsage = {
  phone: string;
  total: number;
  daily: Record<string, number>;
  lastGeneratedAt?: string;
};

export type UsageStoreData = {
  totalGenerations: number;
  users: Record<string, UserUsage>;
};

export type UserQuota = {
  phone: string;
  date: string;
  limit: number;
  used: number;
  remaining: number;
};

type StoreLock = Promise<void>;

const usageGlobal = globalThis as typeof globalThis & {
  autoRepairUsageLock?: StoreLock;
};

const INITIAL_DATA: UsageStoreData = {
  totalGenerations: 0,
  users: {},
};

export async function getUserQuota(phone: string): Promise<UserQuota> {
  const data = await readStore();
  const today = getTodayKey();
  const user = data.users[phone];
  const used = user?.daily[today] || 0;

  return {
    phone,
    date: today,
    limit: DAILY_FREE_LIMIT,
    used,
    remaining: Math.max(DAILY_FREE_LIMIT - used, 0),
  };
}

export async function canGenerateToday(phone: string) {
  const quota = await getUserQuota(phone);

  return quota.remaining > 0;
}

export async function recordGeneration(phone: string) {
  await withStoreLock(async () => {
    const data = await readStore();
    const today = getTodayKey();
    const user = data.users[phone] || {
      phone,
      total: 0,
      daily: {},
    };

    user.total += 1;
    user.daily[today] = (user.daily[today] || 0) + 1;
    user.lastGeneratedAt = new Date().toISOString();
    data.totalGenerations += 1;
    data.users[phone] = user;

    await writeStore(data);
  });

  return getUserQuota(phone);
}

export async function getUsageStats() {
  const data = await readStore();
  const today = getTodayKey();
  const users = Object.values(data.users)
    .map((user) => ({
      phone: user.phone,
      total: user.total,
      today: user.daily[today] || 0,
      remaining: Math.max(DAILY_FREE_LIMIT - (user.daily[today] || 0), 0),
      lastGeneratedAt: user.lastGeneratedAt || "",
    }))
    .sort((a, b) => b.total - a.total);

  return {
    totalGenerations: data.totalGenerations,
    todayGenerations: users.reduce((sum, user) => sum + user.today, 0),
    userCount: users.length,
    dailyLimit: DAILY_FREE_LIMIT,
    users,
  };
}

async function withStoreLock<T>(task: () => Promise<T>) {
  const previousLock = usageGlobal.autoRepairUsageLock || Promise.resolve();
  let releaseLock: () => void = () => {};
  usageGlobal.autoRepairUsageLock = new Promise((resolve) => {
    releaseLock = resolve;
  });

  await previousLock;

  try {
    return await task();
  } finally {
    releaseLock();
  }
}

async function readStore(): Promise<UsageStoreData> {
  try {
    const content = await readFile(getStorePath(), "utf8");
    return {
      ...INITIAL_DATA,
      ...(JSON.parse(content) as UsageStoreData),
    };
  } catch {
    return { ...INITIAL_DATA, users: {} };
  }
}

async function writeStore(data: UsageStoreData) {
  const storePath = getStorePath();
  await mkdir(path.dirname(storePath), { recursive: true });
  await writeFile(storePath, JSON.stringify(data, null, 2), "utf8");
}

function getStorePath() {
  if (process.env.VERCEL) {
    return "/tmp/auto-repair-usage.json";
  }

  return path.join(process.cwd(), ".data", "usage.json");
}

function getTodayKey() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
