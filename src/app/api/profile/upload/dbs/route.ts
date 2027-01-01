import { dbsRules } from "@/lib/files/rules";
import { addDbs } from "@/lib/profile/dbs";
import { documentRoute } from "@/lib/profile/document-route";
import { dbsSchema } from "@/lib/profile/schema";

const { maxFiles, maxBytes, formats, limit } = dbsRules;

export const POST = documentRoute({
  schema: dbsSchema,
  maxFiles,
  maxBytes,
  formats,
  save: async (userId, input, files) => {
    if (files.length === 0) {
      return { status: 400, message: "Please choose your certificate." };
    }
    if (await addDbs(userId, input, files)) return null;
    return {
      status: 409,
      message: `You can have up to ${limit} DBS certificates. Please delete one first.`,
    };
  },
});
