import type { ReactNode } from "react";

/** The narrow layout shared by the sign-in, sign-up and password pages. */
export function FormCard({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="bg-muted px-4 py-8 sm:py-14">
      <div className="mx-auto max-w-lg rounded-lg border bg-card p-5 sm:p-8">
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {intro ? (
          <div className="mt-2 text-muted-foreground">{intro}</div>
        ) : null}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

export const linkStyle =
  "text-primary font-medium underline underline-offset-4 hover:no-underline";
