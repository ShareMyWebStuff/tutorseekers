import Image from "next/image";
import { PlaceholderLink } from "@/components/placeholder-link";
import { Badge } from "@/components/ui/badge";
import { tertiaryLinkClass } from "@/lib/landing/cta-styles";

type BlogCardProps = {
  img: string;
  alt: string;
  author: string;
  publishedDate: string;
  keywords: string[];
  title: string;
  description: string;
};

function initials(name: string) {
  const [first, second] = name.split(" ");
  return `${first[0]}${second[0]}`;
}

export function BlogCard(props: BlogCardProps) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[28px] border bg-white shadow-[0_10px_30px_rgba(0,0,0,0.05)] transition-transform duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="relative overflow-hidden">
        <Image
          src={props.img}
          alt={props.alt}
          width={400}
          height={265}
          className="h-56 w-full object-cover transition duration-300 ease-in-out group-hover:scale-105"
        />
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap gap-2">
          {props.keywords.map((keyword) => (
            <Badge key={keyword}>{keyword}</Badge>
          ))}
        </div>

        <h3 className="mt-4 text-2xl leading-8 font-semibold text-foreground">
          {props.title}
        </h3>
        <p className="mt-3 flex-1 text-sm leading-7 text-muted-foreground">
          {props.description}
        </p>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-brand-accent/18 text-xs font-semibold text-[#A97A00]">
              {initials(props.author)}
            </div>

            <div className="text-sm">
              <p className="font-medium text-foreground">{props.author}</p>
              <p className="text-muted-foreground">{props.publishedDate}</p>
            </div>
          </div>

          <PlaceholderLink className={tertiaryLinkClass}>
            Read article
          </PlaceholderLink>
        </div>
      </div>
    </article>
  );
}
