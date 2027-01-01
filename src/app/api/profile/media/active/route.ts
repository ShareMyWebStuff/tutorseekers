import { setActiveMedia } from "@/lib/profile/media";
import { memberRoute } from "@/lib/profile/route";
import { activeMediaSchema } from "@/lib/profile/schema";

export const POST = memberRoute(activeMediaSchema, setActiveMedia);
