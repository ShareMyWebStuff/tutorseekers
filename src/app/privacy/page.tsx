import type { Metadata } from "next";
import { DraftPage } from "@/components/draft-page";

export const metadata: Metadata = { title: "Privacy notice (draft)" };

export default function PrivacyPage() {
  return (
    <DraftPage title="Privacy notice">
      <h2>What this notice will cover</h2>
      <ul>
        <li>Which details we collect when you sign up, and why.</li>
        <li>
          Who can see them. Other users only ever see your town, never your
          postcode or address.
        </li>
        <li>Which companies process data for us.</li>
        <li>How long we keep your details.</li>
        <li>Your rights, and how to contact us or the ICO.</li>
      </ul>
    </DraftPage>
  );
}
