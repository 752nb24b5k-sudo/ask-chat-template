const encoder = new TextEncoder();

export type AgentTokenPayload = {
  aud: "ask-chat-template-agent";
  exp: number;
  iat: number;
  sub: string;
};

function decodeBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function getPresentedToken(request: Request) {
  const isWebSocketUpgrade = request.headers.get("upgrade")?.toLowerCase() === "websocket";

  if (isWebSocketUpgrade) {
    // Browsers cannot attach Authorization headers to WebSocket upgrades.
    // Only short-lived signed tokens are accepted in the query string.
    return new URL(request.url).searchParams.get("token");
  }

  const authorization = request.headers.get("authorization");
  return authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : null;
}

export async function verifyAgentToken(
  request: Request,
  secret: string | undefined,
): Promise<AgentTokenPayload | null> {
  if (!secret) return null;

  const token = getPresentedToken(request);
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  if (!encodedHeader || !encodedPayload || !encodedSignature) return null;

  try {
    const header = JSON.parse(
      new TextDecoder().decode(decodeBase64Url(encodedHeader)),
    ) as { alg?: string; typ?: string };
    if (header.alg !== "HS256" || header.typ !== "JWT") return null;

    const payload = JSON.parse(
      new TextDecoder().decode(decodeBase64Url(encodedPayload)),
    ) as AgentTokenPayload;

    const now = Math.floor(Date.now() / 1000);
    if (
      payload.aud !== "ask-chat-template-agent" ||
      typeof payload.sub !== "string" ||
      payload.sub.length === 0 ||
      !Number.isFinite(payload.exp) ||
      payload.exp <= now ||
      !Number.isFinite(payload.iat) ||
      payload.iat > now + 30 ||
      payload.exp - payload.iat > 300
    ) {
      return null;
    }

    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );

    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      decodeBase64Url(encodedSignature),
      encoder.encode(`${encodedHeader}.${encodedPayload}`),
    );

    return valid ? payload : null;
  } catch {
    return null;
  }
}

export function agentInstancePrefix(userId: string) {
  let binary = "";
  for (const byte of encoder.encode(userId)) binary += String.fromCharCode(byte);
  const encoded = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
  return `u_${encoded}_`;
}
