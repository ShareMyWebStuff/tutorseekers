import { z } from "zod";
import { problem, readBody } from "@/lib/api";
import { searchPlaces } from "./nearby";

const searchSchema = z.strictObject({ postcode: z.string().max(20) });

/** Answers a search. Postcodes travel in the body, never in the URL. */
export async function answerSearch(request: Request): Promise<Response> {
  const input = await readBody(request, searchSchema);
  if (!input) return problem(400, "Please enter a postcode.");
  return Response.json(await searchPlaces(input.postcode));
}
