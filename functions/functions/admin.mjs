
import { getStore } from "@netlify/blobs";
import {
  createHmac,
  timingSafeEqual,
  randomUUID
} from "node:crypto";

const store = getStore("how-to-wearing-orders");
const COOKIE = "hww_admin_session";
const STATUSES = ["جديد", "قيد التجهيز", "تم الشحن", "تم التسليم", "ملغي"];

function reply(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders
    }
  });
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

function signature(value, secret) {
  return createHmac("sha256", secret)
    .update(value)
    .digest("base64url");
}

function makeSession(secret) {
  const payload = Buffer.from(JSON.stringify({
    expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
    nonce: randomUUID()
  })).toString("base64url");

  return `${payload}.${signature(payload, secret)}`;
}

function validSession(request, secret) {
  const cookies = request.headers.get("cookie") || "";
  const match = cookies.match(/(?:^|;\s*)hww_admin_session=([^;]+)/);

  if (!match) return false;

  const parts = match[1].split(".");
  if (parts.length !== 2) return false;

  const [payload, sig] = parts;

  if (!safeEqual(sig, signature(payload, secret))) return false;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return Number(data.expires) > Date.now();
  } catch {
    return false;
  }
}

function sessionCookie(value) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=604800`;
}

function clearCookie() {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

export default async function handler(request) {
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.SESSION_SECRET;

  if (!password || !secret) {
    return reply({ error: "Admin environment variables are missing." }, 500);
  }

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");
  const isLogin = path.endsWith("/login");
  const isLogout = path.endsWith("/logout");

  try {
    if (isLogin && request.method === "POST") {
      const data = await request.json();

      if (!safeEqual(data.password || "", password)) {
        return reply({ error: "كلمة المرور غير صحيحة" }, 401);
      }

      const token = makeSession(secret);

      return reply(
        { ok: true },
        200,
        { "Set-Cookie": sessionCookie(token) }
      );
    }

    if (isLogout && request.method === "POST") {
      return reply(
        { ok: true },
        200,
        { "Set-Cookie": clearCookie() }
      );
    }

    if (!validSession(request, secret)) {
      return reply({ error: "غير مصرح بالدخول" }, 401);
    }

    if (request.method === "GET") {
      const result = await store.list({ prefix: "order-" });

      const orders = await Promise.all(
        result.blobs.map(blob =>
          store.get(blob.key, { type: "json" })
        )
      );

      orders.sort((a, b) =>
        new Date(b.createdAt) - new Date(a.createdAt)
      );

      return reply({ orders });
    }

    if (request.method === "PATCH") {
      const data = await request.json();
      const id = String(data.id || "");
      const status = String(data.status || "");

      if (!id || !STATUSES.includes(status)) {
        return reply({ error: "بيانات غير صحيحة" }, 400);
      }

      const key = `order-${id}`;
      const order = await store.get(key, { type: "json" });

      if (!order) {
        return reply({ error: "الطلب غير موجود" }, 404);
      }

      order.status = status;
      await store.setJSON(key, order);

      return reply({ ok: true });
    }

    return reply({ error: "Method not allowed" }, 405);
  } catch {
    return reply({ error: "حدث خطأ أثناء تنفيذ الطلب" }, 500);
  }
}
