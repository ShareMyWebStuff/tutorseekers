/** The legal pages, in menu order. Each is at `/company/legal/{doc}`. */
export const legalDocs = {
  terms: { label: "Terms", title: "Terms and conditions" },
  privacy: { label: "Privacy", title: "Privacy policy" },
  cookie: { label: "Cookie", title: "Cookie policy" },
  safeguarding: { label: "Safeguarding", title: "Safeguarding policy" },
} as const;

export type LegalDoc = keyof typeof legalDocs;

export const legalDocNames = Object.keys(legalDocs) as LegalDoc[];

export const legalPath = (doc: LegalDoc) => `/company/legal/${doc}`;
