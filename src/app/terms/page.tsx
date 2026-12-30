import type { Metadata } from "next";
import { DraftPage } from "@/components/draft-page";

export const metadata: Metadata = { title: "Terms (draft)" };

export default function TermsPage() {
  return (
    <DraftPage title="Terms and conditions">
      <h2>What these terms will cover</h2>
      <ul>
        <li>Who can have an account: people aged 18 or over, one each.</li>
        <li>What parents, guardians and tutors agree to when they join.</li>
        <li>What TutorSeekers is, and is not, responsible for.</li>
        <li>How accounts can be suspended or closed.</li>
        <li>How to complain, and which law applies.</li>
      </ul>
    </DraftPage>
  );
}
