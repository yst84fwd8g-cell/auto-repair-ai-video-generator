import { NextResponse } from "next/server";
import {
  isValidPhone,
  normalizePhone,
  setSessionCookie,
  verifyLoginCode,
} from "@/app/lib/auth";
import { getUserQuota } from "@/app/lib/usage-store";

type LoginBody = {
  phone?: string;
  code?: string;
};

export async function POST(request: Request) {
  const body = (await request.json()) as LoginBody;
  const phone = normalizePhone(body.phone || "");
  const code = body.code?.trim() || "";

  if (!isValidPhone(phone)) {
    return NextResponse.json(
      { error: "请输入正确的 11 位手机号。" },
      { status: 400 },
    );
  }

  if (!verifyLoginCode(phone, code)) {
    return NextResponse.json(
      { error: "验证码错误或已过期，请重新获取。" },
      { status: 400 },
    );
  }

  await setSessionCookie(phone);

  return NextResponse.json({
    user: { phone },
    quota: await getUserQuota(phone),
  });
}
