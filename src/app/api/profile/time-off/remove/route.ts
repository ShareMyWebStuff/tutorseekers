import { removeByIdSchema } from "@/lib/availability";
import { removeTimeOff } from "@/lib/profile/availability";
import { memberRoute } from "@/lib/profile/route";
import { lessonRoles } from "@/lib/roles";

export const POST = memberRoute(removeByIdSchema, removeTimeOff, lessonRoles);
