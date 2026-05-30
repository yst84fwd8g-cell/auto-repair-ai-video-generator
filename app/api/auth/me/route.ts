import { NextResponse } from "next/server";
import { getSessionUser } from "@/app/lib/auth";
import { getUserQuota } from "@/app/lib/usage-store";

export async function GET() {
  const user = await getSessionUser();

  if (!user) {
    return NextResponse.json({ user: null, quota: null });
  }

  return NextResponse.json({
    user,
    quota: await getUserQuota(user.phone),
  });
}
