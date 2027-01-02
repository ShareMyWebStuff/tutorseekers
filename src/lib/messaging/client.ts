import type { SendMessage } from "./schema";

type Answer = { conversationId?: string; problem?: string };

export const sendMessage = (values: SendMessage) => post("", values);

export const removeConversation = (conversationId: string) =>
  post("/remove", { conversationId });

/** Answers whether it worked. If not, it is tried again at the next change. */
export const readConversation = async (conversationId: string, upTo: number) =>
  !(await post("/read", { conversationId, upTo })).problem;

async function post(path: string, values: object): Promise<Answer> {
  try {
    const response = await fetch(`/api/messages${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(values),
      signal: AbortSignal.timeout(15_000),
    });
    const answer = await response.json();
    return response.ok ? answer : { problem: answer.message };
  } catch {
    return { problem: "Something went wrong. Please try again." };
  }
}
