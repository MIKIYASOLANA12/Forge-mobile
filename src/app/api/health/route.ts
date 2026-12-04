import { NextResponse } from "next/server";
import { getConfiguredProviders } from "@/lib/ai/router";

export async function GET() {
  return NextResponse.json({
    ok: true,
    aiProviders: getConfiguredProviders(),
    timestamp: new Date().toISOString(),
  });
}
