import { cookies } from "next/headers";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export type SessionUser = {
  phone: string;
};

type SessionPayload = SessionUser & {
  exp: number;
};

const SESSION_COOKIE = "auto_repair_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30;
const CODE_TTL_MS = 1000 * 60 * 10;

const codeStore = globalThis as typeof globalThis & {
  autoRepairLoginCodes?: Map<string, { code: string; expiresAt: number }>;
};

if (!codeStore.autoRepairLoginCodes) {
  codeStore.autoRepairLoginCodes = new Map();
}

export function normalizePhone(phone: string) {
  return phone.replace(/\D/g, "");
}

export function isValidPhone(phone: string) {
  return /^1\d{10}$/.test(normalizePhone(phone));
}

export function createLoginCode(phone: string) {
  const normalizedPhone = normalizePhone(phone);
  const code = String(randomInt(100000, 999999));

  codeStore.autoRepairLoginCodes?.set(normalizedPhone, {
    code,
    expiresAt: Date.now() + CODE_TTL_MS,
  });

  return code;
}

export function verifyLoginCode(phone: string, code: string) {
  const normalizedPhone = normalizePhone(phone);
  const stored = codeStore.autoRepairLoginCodes?.get(normalizedPhone);

  if (!stored || stored.expiresAt < Date.now()) {
    codeStore.autoRepairLoginCodes?.delete(normalizedPhone);
    return false;
  }

  const isValid = stored.code === code.trim();

  if (isValid) {
    codeStore.autoRepairLoginCodes?.delete(normalizedPhone);
  }

  return isValid;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  const payload = verifySessionToken(token);

  if (!payload || payload.exp < Date.now()) {
    return null;
  }

  return {
    phone: payload.phone,
  };
}

export async function setSessionCookie(phone: string) {
  const cookieStore = await cookies();
  const token = createSessionToken({
    phone: normalizePhone(phone),
    exp: Date.now() + SESSION_MAX_AGE * 1000,
  });

  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

function createSessionToken(payload: SessionPayload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = sign(body);

  return `${body}.${signature}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const [body, signature] = token.split(".");

  if (!body || !signature) {
    return null;
  }

  const expectedSignature = sign(body);

  if (!safeEqual(signature, expectedSignature)) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
  } catch {
    return null;
  }
}

function sign(value: string) {
  return createHmac("sha256", getAuthSecret()).update(value).digest("base64url");
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return timingSafeEqual(leftBuffer, rightBuffer);
}

function getAuthSecret() {
  return process.env.AUTH_SECRET || "auto-repair-ai-local-dev-secret";
}
