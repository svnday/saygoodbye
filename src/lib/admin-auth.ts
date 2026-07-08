import { jwtVerify, SignJWT } from "jose";

const cookieName = "saygoodbye_admin";
const encoder = new TextEncoder();

function getAdminPassword() {
  if (process.env.ADMIN_PASSWORD) {
    return process.env.ADMIN_PASSWORD;
  }

  if (process.env.NODE_ENV !== "production") {
    return "admin";
  }

  return null;
}

function getSessionSecret() {
  return encoder.encode(
    process.env.ADMIN_SESSION_SECRET ??
      process.env.ADMIN_PASSWORD ??
      "local-development-admin-session-secret",
  );
}

function parseCookies(cookieHeader: string | null) {
  const cookies = new Map<string, string>();

  if (!cookieHeader) {
    return cookies;
  }

  for (const part of cookieHeader.split(";")) {
    const [rawName, ...rawValue] = part.trim().split("=");
    if (!rawName || rawValue.length === 0) {
      continue;
    }

    cookies.set(rawName, decodeURIComponent(rawValue.join("=")));
  }

  return cookies;
}

export async function createAdminSession(password: string) {
  const expectedPassword = getAdminPassword();

  if (!expectedPassword || password !== expectedPassword) {
    return null;
  }

  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(getSessionSecret());
}

export async function verifyAdminRequest(request: Request) {
  const cookies = parseCookies(request.headers.get("cookie"));
  const token = cookies.get(cookieName);

  if (!token) {
    return false;
  }

  try {
    const { payload } = await jwtVerify(token, getSessionSecret());
    return payload.role === "admin";
  } catch {
    return false;
  }
}

export function adminCookie(token: string) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${cookieName}=${encodeURIComponent(
    token,
  )}; HttpOnly; SameSite=Lax; Path=/; Max-Age=28800${secure}`;
}

export function clearedAdminCookie() {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${cookieName}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}
