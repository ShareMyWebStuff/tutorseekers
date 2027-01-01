import { subjectSchema } from "@/lib/profile/schema";
import { saveSubject } from "@/lib/profile/teaching";
import { tutorRoute } from "@/lib/profile/route";

export const POST = tutorRoute(subjectSchema, saveSubject);
