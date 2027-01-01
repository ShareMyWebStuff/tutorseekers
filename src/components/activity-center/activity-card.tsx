import { FaHandPointRight } from "react-icons/fa";
import type { ActivityCardContent } from "@/components/activity-center/cards";
import { MaybeLink } from "@/components/maybe-link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function ActivityCard({
  title,
  icon: Icon,
  links,
}: ActivityCardContent) {
  return (
    <Card className="h-full bg-[#f8fafc] text-[#1c4966] shadow-sm">
      <CardHeader className="pb-4">
        <h2 className="flex items-center gap-3 text-xl leading-none font-semibold tracking-tight text-primary">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          {title}
        </h2>
      </CardHeader>
      <div className="h-px bg-border" />
      <CardContent className="pt-5">
        <ul className="space-y-3">
          {links.map((link) => {
            const { label, href } =
              typeof link === "string"
                ? { label: link, href: undefined }
                : link;
            return (
              <li key={label}>
                <MaybeLink
                  href={href}
                  className="flex items-start gap-2 text-[15px] transition-colors hover:text-[#e6b25c]"
                >
                  <FaHandPointRight
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  {label}
                </MaybeLink>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
