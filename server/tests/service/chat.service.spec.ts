import { describe, expect, it } from "vitest";
import { createChat } from "../../src/services/chat.service.ts";

describe("createChat", () => {
  it("should create a chat with the given information", async () => {
    const dateValue: Date = new Date();
    const chat = await createChat(dateValue);
    expect(chat).toStrictEqual({
      chatId: chat.chatId,
      createdAt: dateValue,
      messages: [],
      moveLog: [],
    });
  });
});
