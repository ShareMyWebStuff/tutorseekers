import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function DraftPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
      <Alert className="my-6 border-brand-accent bg-brand-accent-soft">
        <AlertTitle>Draft: not yet approved</AlertTitle>
        <AlertDescription className="text-foreground">
          This is placeholder text. It must be replaced with wording checked by
          a qualified person before the site opens to the public.
        </AlertDescription>
      </Alert>
      <div className="space-y-4 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
        {children}
      </div>
    </article>
  );
}
