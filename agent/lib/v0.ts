const V0_API_BASE = "https://api.v0.dev/v2";

export type V0CreateChatResult = {
  chatId: string;
  raw: unknown;
};

export async function createV0Chat(message: string): Promise<V0CreateChatResult> {
  const apiKey = process.env.V0_API_KEY;

  if (!apiKey) {
    throw new Error("V0_API_KEY is not configured for the eve runtime");
  }

  const normalizedMessage = message.trim();
  if (!normalizedMessage) {
    throw new Error("message is required");
  }

  const response = await fetch(`${V0_API_BASE}/chats`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ message: normalizedMessage }),
    cache: "no-store",
  });

  const body = (await response.json().catch(() => null)) as
    | {
        chat?: { id?: string };
        id?: string;
        error?: { message?: string } | string;
      }
    | null;

  if (!response.ok) {
    const reason =
      typeof body?.error === "string"
        ? body.error
        : body?.error?.message ?? `v0 API request failed (${response.status})`;
    throw new Error(reason);
  }

  const chatId = body?.chat?.id ?? body?.id;
  if (!chatId) {
    throw new Error("v0 API response did not contain a chat ID");
  }

  return { chatId, raw: body };
}
