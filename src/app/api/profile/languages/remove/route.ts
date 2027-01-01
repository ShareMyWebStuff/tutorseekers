import { removeLanguageSchema } from "@/lib/profile/schema";
import { removeLanguage } from "@/lib/profile/teaching";
import { tutorRoute } from "@/lib/profile/tutor-route";

export const POST = tutorRoute(removeLanguageSchema, (userId, { languageId }) =>
  removeLanguage(userId, languageId),
);
