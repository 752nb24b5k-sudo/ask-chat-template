import { routeAgentRequest } from "agents";
import { Assistant } from "./assistant";
import { agentInstancePrefix, verifyAgentToken } from "./auth";

export { Assistant };

type Env = {
  AI: Ai;
  Assistant: DurableObjectNamespace;
  AGENT_AUTH_SECRET?: string;
  WEB_ORIGIN?: string;
};

function json(data: unknown, status = 200, headers?: HeadersInit) {
  return Response.json(data, {
    status,
    headers: {
      "cache-control": "no-store",
      ...headers,
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/" && request.method === "GET") {
      return json({
        service: "ask-chat-template-agent",
        status: "ok",
        message: "Cloudflare Agent API is running. Open the web application to use chat.",
        health: "/health",
        api: "/api/agents/assistant/{instance}",
      });
    }

    if (url.pathname === "/health") {
      return json({
        service: "ask-chat-template-agent",
        status: "ok",
        authConfigured: Boolean(env.AGENT_AUTH_SECRET),
        webOriginConfigured: Boolean(env.WEB_ORIGIN),
      });
    }

    const origin = request.headers.get("origin");
    if (!env.WEB_ORIGIN || !origin || origin !== env.WEB_ORIGIN) {
      return json({ error: "Origin is not allowed." }, 403);
    }

    const corsHeaders = {
      "access-control-allow-origin": env.WEB_ORIGIN,
      "access-control-allow-headers": "authorization, content-type, x-partykit-room",
      "access-control-allow-methods": "GET, POST, OPTIONS",
      vary: "Origin",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const token = await verifyAgentToken(request, env.AGENT_AUTH_SECRET);
    if (!token) {
      return json({ error: "Unauthorized." }, 401, corsHeaders);
    }

    const routePrefix = "/api/agents/";
    if (!url.pathname.startsWith(routePrefix)) {
      return json({ error: "Not found." }, 404, corsHeaders);
    }

    let routeParts: string[];
    try {
      routeParts = url.pathname
        .slice(routePrefix.length)
        .split("/")
        .map((part) => decodeURIComponent(part));
    } catch {
      return json({ error: "Invalid agent path." }, 400, corsHeaders);
    }

    const [agentName, instanceName] = routeParts;
    if (
      routeParts.length !== 2 ||
      agentName !== "assistant" ||
      !instanceName ||
      !instanceName.startsWith(agentInstancePrefix(token.sub))
    ) {
      return json({ error: "Agent instance is not available to this user." }, 403, corsHeaders);
    }

    return (
      (await routeAgentRequest(request, env, {
        prefix: "api/agents",
        cors: corsHeaders,
      })) ?? json({ error: "Not found." }, 404, corsHeaders)
    );
  },
} satisfies ExportedHandler<Env>;
