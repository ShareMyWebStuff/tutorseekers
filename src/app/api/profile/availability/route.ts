import { availabilitySchema } from "@/lib/availability";
import { saveAvailability } from "@/lib/profile/availability";
import { tutorRoute } from "@/lib/profile/route";

export const POST = tutorRoute(availabilitySchema, saveAvailability);
