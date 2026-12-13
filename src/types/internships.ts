export const fieldTypes = {
  text: "Short answer",
  textarea: "Paragraph",
  email: "Email",
  tel: "Phone",
  date: "Date",
  select: "Dropdown",
  url: "Web link",
} as const;
export type Question = {
  id: string;
  type: keyof typeof fieldTypes;
  label: string;
  required: boolean;
  options?: string[];
};
export type InternshipBatch = {
  id: string;
  roster_label: string;
  title: string;
  description: string;
  starts_on: string;
  ends_on: string;
  is_published: boolean;
  accepting: boolean;
  opens_on: string | null;
  closes_on: string | null;
  fields: Question[];
};
export const decisions = ["pending", "shortlisted", "accepted", "declined"] as const;
export type InternshipApplication = {
  id: string;
  batch_id: string;
  fields: Question[];
  answers: Record<string, string>;
  created_at: string;
  status: (typeof decisions)[number];
};
export function pakistanDay() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export function phase(batch: InternshipBatch, today = pakistanDay()) {
  return today < batch.starts_on ? "Upcoming" : today > batch.ends_on ? "Completed" : "Ongoing";
}
export function intake(batch: InternshipBatch, today = pakistanDay()) {
  if (!batch.is_published) return "Draft";
  if (!batch.accepting || today > (batch.closes_on || batch.ends_on)) return "Closed";
  if (batch.opens_on && today < batch.opens_on) return "Scheduled";
  return "Open";
}
export function batchLabel(value: string) {
  const batch = value
    .trim()
    .replace(/^(?:batch\s*\d+\s+)?(?:internship coordinator|supervisor)\s+[-–—]\s+/i, "")
    .replace(/^Winter\s*-\s*(\d{4})$/i, "Winter $1");
  const number = /^(?:batch\s*[-#:]?\s*)?0*(\d+)$/i.exec(batch);
  return number ? `Batch ${number[1]}` : batch;
}
export function batchKey(value: string) {
  return batchLabel(value)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
