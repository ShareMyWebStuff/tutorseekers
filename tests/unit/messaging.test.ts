import { expect, it } from "vitest";
import { shortTimeLabel, splitLinks, timeLabel } from "@/lib/messaging/labels";
import { sendMessageSchema } from "@/lib/messaging/schema";

const links = (message: string) =>
  splitLinks(message).flatMap(({ href }) => href ?? []);

it("finds web addresses, without the full stop or bracket after them", () => {
  expect(
    links("See https://example.com/a?b=1. (Or http://example.org/c)"),
  ).toEqual(["https://example.com/a?b=1", "http://example.org/c"]);
  expect(links("javascript:alert(1) ftp://a.com www.a.com https://")).toEqual(
    [],
  );
});

it("never loses any of the words", () => {
  for (const message of [
    "Hello",
    "https://example.com",
    "https://a.com https://b.com!",
    "Broken https://[x and https://fine.com, yes\nNew line",
  ]) {
    expect(
      splitLinks(message)
        .map(({ text }) => text)
        .join(""),
    ).toBe(message);
  }
});

it("shows UK times, and only the time for today", () => {
  const sent = new Date("2027-07-01T22:30:00Z");
  expect(timeLabel(sent)).toBe("1 Jul 2027, 23:30");
  expect(shortTimeLabel(sent, new Date("2027-07-01T22:59:00Z"))).toBe("23:30");
  // Already the next day in the UK.
  expect(shortTimeLabel(sent, new Date("2027-07-01T23:01:00Z"))).toBe(
    "1 Jul 2027",
  );
});

it("checks the length of what people send", () => {
  const conversationId = "3f0f5b0e-6c1e-4a57-9a53-0d6f3c1f2b11";
  const isAllowed = (input: object) =>
    sendMessageSchema.safeParse(input).success;
  expect(isAllowed({ conversationId, message: "a" })).toBe(true);
  expect(isAllowed({ conversationId, message: "  \n " })).toBe(false);
  expect(isAllowed({ conversationId, message: "a".repeat(1000) })).toBe(true);
  expect(isAllowed({ conversationId, message: "a".repeat(1001) })).toBe(false);
  expect(isAllowed({ conversationId, message: "a\0b" })).toBe(false);
  expect(isAllowed({ tutorId: "t", message: "Too short" })).toBe(false);
  expect(isAllowed({ tutorId: "t", message: "Long enough" })).toBe(true);
  expect(isAllowed({ message: "Long enough" })).toBe(false);
});
