// How a student is written on a class list: an email or a registration number.
// Shared by the server (who may come in) and the Classes page (reading a pasted list).

/**
 * Two spellings of the same student give the same key:
 * 2023/bcs/045, 2023-BCS-045 and "2023 / BCS / 045" are one registration number.
 */
export function studentKey(entry: string): string {
  const text = entry.normalize('NFKC').trim();
  if (text.includes('@')) return text.toLowerCase();
  return text
    .toUpperCase()
    .replace(/[\s/\\._\-\u2010-\u2015]+/g, '/')
    .replace(/^\/|\/$/g, '');
}

/** Emails and registration numbers. Not the names, headings and row numbers that come along with a pasted list. */
export function isStudentEntry(entry: string): boolean {
  if (entry.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(entry.trim());
  return isRegistrationNumber(entry);
}

/** At least one digit, at least 3 characters, never an email, and not a bare row number such as 12. */
export function isRegistrationNumber(text: string): boolean {
  const key = studentKey(text);
  return !text.includes('@') && key.length >= 3 && /\d/.test(key) && !/^\d{1,3}$/.test(key);
}

/** Reads a list pasted from a document, a spreadsheet or a message. Each student is kept once. */
export function parseStudentList(text: string): { students: string[]; skipped: string[] } {
  const students = new Map<string, string>();
  const skipped: string[] = [];
  for (const part of text.split(/[\n\r,;\t]+/)) {
    const line = part.trim().replace(/^\d{1,3}[.)]\s+/, ''); // "1. 2025/BCS/104" in a numbered list
    if (!line) continue;
    // Several on one line with only spaces between them. "2025 / BCS / 104" is one number, so it stays whole.
    const words = line.split(/\s+/);
    const separate = words.length > 1 && words.every((w) => w.includes('@') || /\d[/-]|[/-]\d/.test(w));
    for (const entry of separate ? words : [line]) {
      if (isStudentEntry(entry)) {
        if (!students.has(studentKey(entry))) students.set(studentKey(entry), entry);
      } else {
        skipped.push(entry);
      }
    }
  }
  return { students: [...students.values()], skipped };
}
