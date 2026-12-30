import type { ReactNode } from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "react-email";

const navy = "#1c4966";
const navyDark = "#0e2443";
const font = "Figtree, 'Segoe UI', Helvetica, Arial, sans-serif";

/** Every email gets the site address, for the logo and links. */
export type EmailProps = { siteUrl: string };

export const previewSite = "http://localhost:3000";

export function EmailLayout({
  siteUrl,
  preview,
  heading,
  greetingName,
  children,
}: EmailProps & {
  preview: string;
  heading: string;
  greetingName: string;
  children: ReactNode;
}) {
  return (
    <Html lang="en-GB">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: "#e8edf0", fontFamily: font, margin: 0 }}>
        <Container
          style={{
            backgroundColor: "#ffffff",
            margin: "24px auto",
            maxWidth: "600px",
          }}
        >
          <Section style={{ backgroundColor: navy, padding: "24px 32px" }}>
            <Link href={siteUrl}>
              <Img
                src={`${siteUrl}/images/logo.png`}
                alt="TutorSeekers"
                width="220"
                height="41"
                style={{ color: "#ffffff", fontSize: "22px" }}
              />
            </Link>
          </Section>
          <Section style={{ padding: "24px 32px" }}>
            <Heading
              as="h1"
              style={{
                color: navyDark,
                fontSize: "26px",
                margin: "8px 0 20px",
              }}
            >
              {heading}
            </Heading>
            <Paragraph>Hi {greetingName},</Paragraph>
            {children}
          </Section>
          <Section style={{ padding: "0 32px 24px" }}>
            <Hr style={{ borderColor: "#d2dbe0", margin: "0 0 12px" }} />
            <Text style={{ color: "#45596b", fontSize: "13px", margin: 0 }}>
              This is an automated message from TutorSeekers. Please do not
              reply directly to this email.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export function Paragraph({ children }: { children: ReactNode }) {
  return (
    <Text
      style={{
        color: navyDark,
        fontSize: "16px",
        lineHeight: "25px",
        margin: "0 0 16px",
      }}
    >
      {children}
    </Text>
  );
}

export function InfoBox({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Section
      style={{
        backgroundColor: "#d2e6f3",
        borderRadius: "8px",
        margin: "0 0 20px",
        padding: "16px 20px",
      }}
    >
      <Text
        style={{
          color: navyDark,
          fontSize: "16px",
          fontWeight: 700,
          margin: "0 0 4px",
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          color: navyDark,
          fontSize: "15px",
          lineHeight: "23px",
          margin: 0,
        }}
      >
        {children}
      </Text>
    </Section>
  );
}

export function EmailButton({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Button
      href={href}
      style={{
        backgroundColor: "#e6b25c",
        borderRadius: "8px",
        color: navyDark,
        fontSize: "16px",
        fontWeight: 700,
        margin: "0 0 20px",
        padding: "14px 24px",
      }}
    >
      {children}
    </Button>
  );
}

export function FallbackLink({ href, to }: { href: string; to: string }) {
  return (
    <>
      <Text style={{ color: "#45596b", fontSize: "14px", margin: "0 0 4px" }}>
        If the button does not open, copy and paste this link into your browser
        to {to}:
      </Text>
      <Link
        href={href}
        style={{ color: navy, fontSize: "14px", wordBreak: "break-all" }}
      >
        {href}
      </Link>
    </>
  );
}
