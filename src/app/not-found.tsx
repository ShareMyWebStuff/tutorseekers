import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-3 mb-6">
        The page may have moved, or the address may be mistyped.
      </p>
      <Link href="/" className={buttonVariants()}>
        Go to the home page
      </Link>
    </div>
  );
}
