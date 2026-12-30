import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

const steps = [
  {
    title: "Create your account",
    text: "Tell us whether you are a parent, a guardian or a tutor. It takes a few minutes.",
  },
  {
    title: "Set your location",
    text: "Enter your postcode and choose your town. Other people only ever see the town.",
  },
  {
    title: "See what is nearby",
    text: "Look up the towns and villages within 15 miles of any UK postcode.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="bg-sky-light">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-24">
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            Find the right tutor, close to home
          </h1>
          <p className="mt-5 max-w-xl text-lg">
            TutorSeekers connects parents and guardians with tutors in their
            area, with safeguarding at the centre of how we work.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/sign-up?type=parent"
              className={buttonVariants({ size: "lg" })}
            >
              I am looking for a tutor
            </Link>
            <Link
              href="/sign-up?type=tutor"
              className={buttonVariants({ size: "lg", variant: "outline" })}
            >
              I am a tutor
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <h2 className="text-2xl font-bold sm:text-3xl">How it works</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title}>
              <span
                aria-hidden="true"
                className="flex size-10 items-center justify-center rounded-full bg-gold font-bold text-navy-dark"
              >
                {index + 1}
              </span>
              <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20">
        <div className="rounded-lg border-l-4 border-gold bg-[#fdf7ec] p-6">
          <h2 className="text-xl font-bold">Safeguarding comes first</h2>
          <p className="mt-2 max-w-2xl">
            Everyone with an account must be 18 or over and must read our{" "}
            <Link
              href="/safeguarding"
              className="font-medium underline underline-offset-4"
            >
              safeguarding policy
            </Link>{" "}
            before joining.
          </p>
        </div>
      </section>
    </>
  );
}
