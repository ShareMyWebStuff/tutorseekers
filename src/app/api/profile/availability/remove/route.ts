import { removeByIdSchema } from "@/lib/availability";
import { removeAvailability } from "@/lib/profile/availability";
import { tutorRoute } from "@/lib/profile/route";

export const POST = tutorRoute(removeByIdSchema, removeAvailability);
