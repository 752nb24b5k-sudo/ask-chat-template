import { defineTool } from "eve/tools";
import { z } from "zod";
import { createV0Chat } from "../lib/v0";

export default defineTool({
  description:
    "Create a v0 application chat from a natural-language prompt. Returns the v0 chat ID for follow-up generation.",
  inputSchema: z.object({
    message: z.string().trim().min(1).max(12000),
  }),
  async execute({ message }) {
    const result = await createV0Chat(message);
    return {
      provider: "v0",
      chatId: result.chatId,
      status: "created",
    };
  },
});
