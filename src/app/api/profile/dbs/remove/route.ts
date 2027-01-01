import { removeByIdSchema } from "@/lib/availability";
import { removeDbs } from "@/lib/profile/dbs";
import { tutorRoute } from "@/lib/profile/route";

export const POST = tutorRoute(removeByIdSchema, removeDbs);
