import { NextResponse } from "next/server";
import { getUsageStats } from "@/app/lib/usage-store";

export async function GET() {
  return NextResponse.json(await getUsageStats());
}
