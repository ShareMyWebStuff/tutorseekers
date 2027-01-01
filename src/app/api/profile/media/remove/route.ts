import { removeMedia } from "@/lib/profile/media";
import { memberRoute } from "@/lib/profile/route";
import { removeMediaSchema } from "@/lib/profile/schema";

export const POST = memberRoute(removeMediaSchema, removeMedia);
