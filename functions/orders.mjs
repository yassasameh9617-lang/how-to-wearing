import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";

const store = getStore("how-to-wearing-orders");

function reply(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

export default async function handler(request) {
  if (request.method !== "POST") {
    return reply({ error: "Method not allowed" }, 405);
  }

  try {
    const data = await request.json();

    const name = String(data.name || "").trim();
    const phone = String(data.phone || "").trim();
    const address = String(data.address || "").trim();
    const items = String(data.items || "").trim();
    const total = String(data.total || "").trim();

    if (!name || !phone || !address || !items || !total) {
      return reply({ error: "Please complete all order fields." }, 400);
    }

    const order = {
      id: randomUUID(),
      name,
      phone,
      address,
      items,
      total,
      status: "جديد",
      createdAt: new Date().toISOString()
    };

    await store.setJSON(`order-${order.id}`, order);

    return reply({ ok: true, id: order.id }, 201);
  } catch {
    return reply({ error: "Could not save the order." }, 500);
  }
}
