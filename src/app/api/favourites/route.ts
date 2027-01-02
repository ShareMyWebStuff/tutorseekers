import { favouriteRoles, setFavourite } from "@/lib/profile/favourites";
import { memberRoute } from "@/lib/profile/route";
import { favouriteSchema } from "@/lib/profile/schema";

export const POST = memberRoute(favouriteSchema, setFavourite, favouriteRoles);
