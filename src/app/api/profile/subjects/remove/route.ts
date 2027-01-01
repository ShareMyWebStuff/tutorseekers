import { removeSubjectSchema } from "@/lib/profile/schema";
import { removeSubject } from "@/lib/profile/teaching";
import { tutorRoute } from "@/lib/profile/tutor-route";

export const POST = tutorRoute(
  removeSubjectSchema,
  (userId, { subjectId, levels }) => removeSubject(userId, subjectId, levels),
);
