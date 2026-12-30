import {
  EmailButton,
  EmailLayout,
  FallbackLink,
  InfoBox,
  Paragraph,
  previewSite,
  type EmailProps,
} from "./components/layout";

type Props = EmailProps & { name: string; url: string };

export default function ResetPasswordEmail({ siteUrl, name, url }: Props) {
  return (
    <EmailLayout
      siteUrl={siteUrl}
      preview="Use the button to reset your TutorSeekers password."
      heading="Reset your password"
      greetingName={name}
    >
      <Paragraph>
        We received a request to reset your TutorSeekers password. If that was
        you, press the button below and choose a new password.
      </Paragraph>
      <InfoBox title="Your secure reset link">
        The link works once, for one hour. If you did not ask to reset your
        password, you can safely ignore this email and no changes will be made.
      </InfoBox>
      <EmailButton href={url}>Reset my password</EmailButton>
      <FallbackLink href={url} to="choose a new password" />
    </EmailLayout>
  );
}

ResetPasswordEmail.PreviewProps = {
  siteUrl: previewSite,
  name: "Sam",
  url: `${previewSite}/reset-password?token=example`,
} satisfies Props;
