import { NextRequest, NextResponse } from "next/server";
import { get, put } from "@vercel/blob";

export const dynamic = "force-dynamic";

const ALLOWED_COLLECTIONS = new Set([
  "products",
  "orders",
  "settings",
  "adminUsers",
  "coupons",
]);

function isBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export async function GET(request: NextRequest) {
  const collection = request.nextUrl.searchParams.get("collection") || "";
  if (!ALLOWED_COLLECTIONS.has(collection)) {
    return NextResponse.json(
      { ok: false, error: "Invalid collection" },
      { status: 400 }
    );
  }

  if (!isBlobConfigured()) {
    return NextResponse.json(
      { ok: true, cloud: false, data: null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const result = await get(`store/${collection}.json`, {
      access: "private",
    });

    if (!result || result.statusCode !== 200 || !result.stream) {
      return NextResponse.json(
        { ok: true, cloud: true, data: null },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const text = await new Response(result.stream).text();
    const data = text ? JSON.parse(text) : null;

    return NextResponse.json(
      { ok: true, cloud: true, data },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.toLowerCase().includes("not found") || msg.includes("404")) {
      return NextResponse.json(
        { ok: true, cloud: true, data: null },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
    console.error(`GET /api/store (${collection}) error:`, err);
    return NextResponse.json(
      { ok: false, cloud: true, data: null, error: "Read failed" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      collection?: string;
      data?: unknown;
    };
    const collection = body.collection || "";

    if (!ALLOWED_COLLECTIONS.has(collection)) {
      return NextResponse.json(
        { ok: false, error: "Invalid collection" },
        { status: 400 }
      );
    }

    if (!isBlobConfigured()) {
      return NextResponse.json(
        { ok: true, cloud: false },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    await put(`store/${collection}.json`, JSON.stringify(body.data), {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/json",
    });

    return NextResponse.json(
      { ok: true, cloud: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("POST /api/store error:", err);
    return NextResponse.json(
      { ok: false, error: "Write failed" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
