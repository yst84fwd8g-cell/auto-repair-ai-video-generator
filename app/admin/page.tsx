"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type AdminStats = {
  totalGenerations: number;
  todayGenerations: number;
  userCount: number;
  dailyLimit: number;
  users: Array<{
    phone: string;
    total: number;
    today: number;
    remaining: number;
    lastGeneratedAt: string;
  }>;
};

const EMPTY_STATS: AdminStats = {
  totalGenerations: 0,
  todayGenerations: 0,
  userCount: 0,
  dailyLimit: 20,
  users: [],
};

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats>(EMPTY_STATS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/stats", { cache: "no-store" });
      const data = (await response.json()) as AdminStats & { error?: string };

      if (!response.ok) {
        setError(data.error || "统计数据读取失败。");
        return;
      }

      setStats(data);
    } catch {
      setError("请求失败，请稍后重试。");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen px-4 py-6 text-ink sm:px-6 lg:px-8">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div className="flex flex-col gap-4 pt-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-steel">
              Admin Dashboard
            </p>
            <h1 className="text-4xl font-semibold tracking-normal text-ink sm:text-5xl">
              后台统计
            </h1>
            <p className="mt-4 text-base leading-7 text-steel">
              查看手机号用户、今日生成次数和累计生成次数。
            </p>
          </div>

          <div className="flex gap-3">
            <Link
              href="/"
              className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-ink shadow-[0_18px_60px_rgba(20,23,31,0.07)]"
            >
              返回首页
            </Link>
            <button
              type="button"
              onClick={loadStats}
              className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white"
            >
              刷新
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="累计生成" value={stats.totalGenerations} />
          <StatCard label="今日生成" value={stats.todayGenerations} />
          <StatCard label="用户数量" value={stats.userCount} />
        </div>

        <section className="overflow-hidden rounded-[28px] border border-white/80 bg-white/80 shadow-[0_24px_80px_rgba(20,23,31,0.08)] backdrop-blur-xl">
          <div className="border-b border-line px-5 py-4 sm:px-7">
            <h2 className="text-lg font-semibold">用户额度明细</h2>
            <p className="mt-1 text-sm text-steel">每天免费 {stats.dailyLimit} 次。</p>
          </div>

          {isLoading ? (
            <div className="px-5 py-12 text-center text-sm text-steel">正在读取统计...</div>
          ) : error ? (
            <div className="px-5 py-12 text-center text-sm text-red-600">{error}</div>
          ) : stats.users.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-steel">
              暂无生成记录。
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-[#f5f5f7] text-steel">
                  <tr>
                    <th className="px-5 py-4 font-semibold">手机号</th>
                    <th className="px-5 py-4 font-semibold">今日已用</th>
                    <th className="px-5 py-4 font-semibold">今日剩余</th>
                    <th className="px-5 py-4 font-semibold">累计生成</th>
                    <th className="px-5 py-4 font-semibold">最近生成</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.users.map((user) => (
                    <tr key={user.phone} className="border-t border-line">
                      <td className="px-5 py-4 font-semibold">{maskPhone(user.phone)}</td>
                      <td className="px-5 py-4">{user.today}</td>
                      <td className="px-5 py-4">{user.remaining}</td>
                      <td className="px-5 py-4">{user.total}</td>
                      <td className="px-5 py-4 text-steel">
                        {formatDate(user.lastGeneratedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-[24px] border border-white/80 bg-white/80 p-5 shadow-[0_24px_80px_rgba(20,23,31,0.08)] backdrop-blur-xl">
      <p className="text-sm font-semibold text-steel">{label}</p>
      <p className="mt-3 text-4xl font-semibold text-ink">{value}</p>
    </div>
  );
}

function maskPhone(phone: string) {
  if (phone.length !== 11) {
    return phone;
  }

  return `${phone.slice(0, 3)}****${phone.slice(7)}`;
}

function formatDate(value: string) {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}
