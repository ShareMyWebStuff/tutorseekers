import { z } from "zod";

/** The message rules, used by both the browser and the server. */

export const MESSAGE_MAX = 1000;
/** A first message to a tutor has to say something useful. */
export const ENQUIRY_MIN = 10;

const words = z
  .string()
  .trim()
  .max(MESSAGE_MAX, `Messages cannot exceed ${MESSAGE_MAX} characters.`)
  // The database cannot store this character.
  .refine((value) => !value.includes("\0"), "Please check your message.");

export const enquirySchema = z.strictObject({
  tutorId: z.string().min(1).max(100),
  message: words.min(
    ENQUIRY_MIN,
    `Message must be at least ${ENQUIRY_MIN} characters.`,
  ),
});

export const replySchema = z.strictObject({
  conversationId: z.uuid(),
  message: words.min(1, "Enter a message."),
});

/** Starts a conversation with a tutor, or adds to one. */
export const sendMessageSchema = z.union([enquirySchema, replySchema]);
export type SendMessage = z.output<typeof sendMessageSchema>;

/** Everything up to the newest message on the page, as more may have arrived. */
export const readConversationSchema = z.strictObject({
  conversationId: z.uuid(),
  upTo: z.int().positive().max(2_147_483_647),
});

export const removeConversationSchema = z.strictObject({
  conversationId: z.uuid(),
});
