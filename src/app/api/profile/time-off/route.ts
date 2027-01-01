import { timeOffSchema } from "@/lib/availability";
import { addTimeOff } from "@/lib/profile/availability";
import { memberRoute } from "@/lib/profile/route";
import { lessonRoles } from "@/lib/roles";

export const POST = memberRoute(timeOffSchema, addTimeOff, lessonRoles);
