import { BlogCard } from "@/components/landing/blog-card";
import { SectionHeading } from "@/components/landing/section-heading";
import { PlaceholderLink } from "@/components/placeholder-link";
import { buttonVariants } from "@/components/ui/button";
import { latestBlogsCopy } from "@/lib/landing/copy";
import { primaryCtaClass } from "@/lib/landing/cta-styles";
import { cn } from "@/lib/utils";

// Placeholder articles, until there is a real blog.
const articles = [
  {
    img: "/images/blog/maths.jpg",
    alt: "Maths study guide cover image",
    author: "Amy Robinson",
    publishedDate: "March 12, 2026",
    keywords: ["Maths", "GCSE"],
    title: "How to Build a Study Routine That Actually Sticks",
    description:
      "Simple planning methods and realistic weekly targets that help students stay consistent through exam season.",
  },
  {
    img: "/images/blog/languages.jpg",
    alt: "Language learning revision guide cover image",
    author: "David Clarke",
    publishedDate: "March 6, 2026",
    keywords: ["Languages", "Study Guide"],
    title: "How to Improve Language Learning Retention",
    description:
      "Practical methods for improving vocabulary retention and confidence when learning a new language.",
  },
  {
    img: "/images/blog/physics.jpg",
    alt: "Physics revision guide cover image",
    author: "TutorSeekers Team",
    publishedDate: "February 28, 2026",
    keywords: ["Physics", "A-Level"],
    title: "Approaching Physics Questions with Confidence",
    description:
      "A clear framework to break down complex physics questions and improve your exam performance.",
  },
];

export function LatestBlogsSection() {
  return (
    <section className="border-b bg-white py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={latestBlogsCopy.eyebrow}
          title={
            <>
              <span className="text-brand-teal">Helpful reading</span> between
              lessons
            </>
          }
          description={latestBlogsCopy.description}
        />

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {articles.map((article) => (
            <BlogCard key={article.title} {...article} />
          ))}
        </div>

        <div className="mt-10 flex justify-center">
          <PlaceholderLink
            className={cn(
              buttonVariants({ size: "lg" }),
              `min-w-[13.5rem] ${primaryCtaClass}`,
            )}
          >
            View all articles
          </PlaceholderLink>
        </div>
      </div>
    </section>
  );
}
