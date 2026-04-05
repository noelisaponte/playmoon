import { describe, expect, it } from "vitest";
import { createChat } from "../../src/services/chat.service.ts";

describe("createChat", () => {
  it("should create a chat with the given information", async () => {
    const chat = await createChat(new Date());
    expect(chat).toStrictEqual({
      chatId: chat.chatId,
      createdAt: new Date(),
      messages: [],
      moveLog: [],
    });
  });
});
