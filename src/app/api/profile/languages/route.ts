import { languageSchema } from "@/lib/profile/schema";
import { saveLanguage } from "@/lib/profile/teaching";
import { tutorRoute } from "@/lib/profile/tutor-route";

export const POST = tutorRoute(languageSchema, saveLanguage);
