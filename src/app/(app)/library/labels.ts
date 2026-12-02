export const WRITING_TYPE_LABEL: Record<string, string> = {
  opinion: "Opinion",
  client_email: "Client email",
  ielts_task2: "IELTS Task 2",
  ielts_task1_academic: "IELTS Task 1 (Academic)",
  ielts_task1_gt: "IELTS Task 1 (General Training)",
};

/** "opening-a-call" -> "Opening a call" */
export function situationLabel(s: string) {
  const t = s.replaceAll("-", " ");
  return t[0].toUpperCase() + t.slice(1);
}

/** Sets the hue for `tint` and `tint-icon`. */
export function tintVar(value: string) {
  return { "--tint": value } as React.CSSProperties;
}
