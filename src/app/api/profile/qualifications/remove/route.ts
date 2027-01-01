import { removeQualification } from "@/lib/profile/qualifications";
import { tutorRoute } from "@/lib/profile/route";
import { removeQualificationSchema } from "@/lib/profile/schema";

export const POST = tutorRoute(removeQualificationSchema, removeQualification);
