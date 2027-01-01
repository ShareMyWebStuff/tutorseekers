import { certificateRules } from "@/lib/files/rules";
import { documentRoute } from "@/lib/profile/document-route";
import { saveQualification } from "@/lib/profile/qualifications";
import { qualificationSchema } from "@/lib/profile/schema";

const { maxBytes, formats, limit } = certificateRules;

const problems = {
  missing: { status: 404, message: "That qualification has been deleted." },
  full: {
    status: 409,
    message: `You can have up to ${limit} qualifications. Please delete one first.`,
  },
  "no certificate": { status: 400, message: "Please choose your certificate." },
};

export const POST = documentRoute({
  schema: qualificationSchema,
  maxFiles: 1,
  maxBytes,
  formats,
  save: async (userId, input, [certificate = null]) => {
    const outcome = await saveQualification(userId, input, certificate);
    return outcome === "saved" ? null : problems[outcome];
  },
});
