import { NextResponse } from "next/server";
import { getServerViewer } from "@/lib/session";

const encoder = new TextEncoder();

function encodeBase64Url(value: Uint8Array) {
  let binary = "";
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

function encodeAgentInstancePrefix(userId: string) {
  return `u_${encodeBase64Url(encoder.encode(userId))}_`;
}

function encodeBase64UrlPayload(value: Record<string, unknown>) {
  return encodeBase64Url(encoder.encode(JSON.stringify(value)));
}

async function signToken(secret: string, payload: Record<string, unknown>) {
  const header = encodeBase64UrlPayload({ alg: "HS256", typ: "JWT" });
  const body = encodeBase64UrlPayload(payload);
  const unsigned = `${header}.${body}`;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(unsigned)),
  );

  return `${unsigned}.${encodeBase64Url(signature)}`;
}

export async function GET() {
  const secret = process.env.AGENT_AUTH_SECRET?.trim();
  if (!secret || secret.length < 32) {
    return NextResponse.json(
      { error: "Cloudflare Agent authentication is not configured." },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }

  const viewer = await getServerViewer();
  if (!viewer) {
    return NextResponse.json(
      { error: "Sign in to continue." },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }

  const now = Math.floor(Date.now() / 1000);
  const token = await signToken(secret, {
    aud: "ask-chat-template-agent",
    exp: now + 300,
    iat: now,
    sub: viewer.id,
  });

  return NextResponse.json(
    {
      token,
      agentInstancePrefix: encodeAgentInstancePrefix(viewer.id),
      expiresAt: new Date((now + 300) * 1000).toISOString(),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
