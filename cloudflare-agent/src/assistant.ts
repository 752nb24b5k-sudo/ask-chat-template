import { AIChatAgent } from "@cloudflare/ai-chat";
import { createAI } from "agents/models/ai-sdk";
import { convertToModelMessages, streamText } from "ai";

type Env = {
  AI: Ai;
};

export class Assistant extends AIChatAgent<Env> {
  override maxPersistedMessages = 200;

  override chatRecovery = {
    maxAttempts: 3,
    terminalMessage: "The response was interrupted. Please try again.",
  };

  async onChatMessage() {
    const ai = createAI({ binding: this.env.AI });
    const result = streamText({
      model: ai("@cf/zai-org/glm-4.7-flash"),
      messages: await convertToModelMessages(this.messages),
    });

    return result.toUIMessageStreamResponse();
  }
}
