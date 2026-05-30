import { NextResponse } from "next/server";
import { createLoginCode, isValidPhone, normalizePhone } from "@/app/lib/auth";

type RequestCodeBody = {
  phone?: string;
};

export async function POST(request: Request) {
  const body = (await request.json()) as RequestCodeBody;
  const phone = normalizePhone(body.phone || "");

  if (!isValidPhone(phone)) {
    return NextResponse.json(
      { error: "请输入正确的 11 位手机号。" },
      { status: 400 },
    );
  }

  const code = createLoginCode(phone);

  return NextResponse.json({
    message: "验证码已生成。",
    devCode: code,
  });
}
