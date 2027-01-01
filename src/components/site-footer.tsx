import Image from "next/image";
import Link from "next/link";
import { PlaceholderLink } from "@/components/placeholder-link";
import { legalDocNames, legalDocs, legalPath } from "@/lib/legal-docs";

type FooterLink = { label: string; href?: string };

/** Pages that are not built yet. */
const placeholders = (...labels: string[]): FooterLink[] =>
  labels.map((label) => ({ label }));

const linkClass =
  "text-sm text-primary-foreground/80 transition-colors hover:text-brand-teal hover:underline";

const groups = [
  {
    title: "Company",
    links: [
      ...legalDocNames.map((doc) => ({
        label: legalDocs[doc].label,
        href: legalPath(doc),
      })),
      { label: "FAQs", href: "/company/faq" },
      ...placeholders("Contact Us"),
    ],
  },
  {
    title: "For Families",
    links: placeholders(
      "Find a Tutor",
      "Knowledge Centre",
      "Blogs",
      "Questions & Answers",
    ),
  },
  {
    title: "For Tutors",
    links: [
      { label: "Become a Tutor", href: "/become-a-tutor" },
      ...placeholders("Tutor Courses", "Video Courses", "Knowledge Centre"),
    ],
  },
  {
    title: "Popular Subjects",
    links: placeholders(
      "Maths",
      "English",
      "Biology",
      "Chemistry",
      "Physics",
      "French",
    ),
  },
];

export function SiteFooter() {
  return (
    <footer className="w-full bg-primary text-primary-foreground">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6">
        <div className="grid gap-8 py-12 md:grid-cols-2 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-6">
          <div className="min-w-0">
            {/* The home page sends people who are signed in to their activity center. */}
            <Link href="/" className="inline-block max-w-full">
              <Image
                src="/images/site-logo.png"
                alt="TutorSeekers"
                width={1162}
                height={215}
                className="h-12 w-auto max-w-full sm:h-14"
              />
            </Link>
            <p className="mt-4 max-w-md text-sm leading-7 text-primary-foreground/80 sm:text-base">
              Search by real availability, keep tutoring organised from any
              device, and give parents and students clearer visibility between
              lessons.
            </p>
          </div>

          {groups.map((group) => (
            <section key={group.title} className="min-w-0">
              <h2 className="text-base font-semibold">{group.title}</h2>
              <ul className="mt-4 space-y-2">
                {group.links.map(({ label, href }) => (
                  <li key={label}>
                    {href ? (
                      <Link href={href} className={linkClass}>
                        {label}
                      </Link>
                    ) : (
                      <PlaceholderLink className={linkClass}>
                        {label}
                      </PlaceholderLink>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>

      <div className="w-full border-t" />

      <div className="mx-auto w-full max-w-[1280px] px-4 py-5 text-center sm:px-6">
        <p className="text-sm text-primary-foreground/85">
          Copyright &copy; 2015 - 2026 Cameron and Guy Limited
        </p>
      </div>
    </footer>
  );
}
