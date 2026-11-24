export const SUBJECTS = ["Maths", "Physics", "Mobile", "OOP"];

export function isSubject(value: unknown): value is string {
  return typeof value === "string" && SUBJECTS.includes(value);
}
