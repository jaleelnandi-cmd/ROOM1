export type IdDetails = {
  idType: string;
  name: string;
  idNumber: string;
  dob: string;
  address: string;
  gender: string;
  confidence: number;
};

const clean = (value: string) => value.replace(/[|•·]/g, " ").replace(/\s+/g, " ").trim();
const titleCase = (value: string) => value.toLowerCase().replace(/(^|\s)([a-z])/g, (_, space, letter) => `${space}${letter.toUpperCase()}`);

export function normalizeDob(raw: string): string {
  const match = raw.match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/);
  if (!match) return "";
  let [_, d, m, y] = match;
  if (y.length === 2) y = (Number(y) > 30 ? "19" : "20") + y;
  return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

function labelValue(lines: string[], labels: string[]): string {
  for (const line of lines) {
    for (const label of labels) {
      const regex = new RegExp(`${label}\\s*[:\\-]?\\s*(.+)`, "i");
      const match = line.match(regex);
      if (match) return clean(match[1]);
    }
  }
  return "";
}

function addressAfterLabel(lines: string[]): string {
  const start = lines.findIndex((line) => /\baddress\b/i.test(line));
  if (start === -1) return "";
  const parts: string[] = [];
  for (let i = start; i < Math.min(lines.length, start + 6); i++) {
    let line = lines[i].replace(/^address\s*[:\-]?\s*/i, "");
    if (i > start && /(date of birth|dob|gender|male|female|transgender|pan|income tax)/i.test(line)) break;
    if (/\b\d{6}\b/.test(line) && i > start) { parts.push(line); break; }
    parts.push(line);
  }
  return clean(parts.join(" "));
}

export function extractIdDetails(text: string): IdDetails {
  const rawLines = text.split(/\r?\n/).map((line) => clean(line)).filter(Boolean);
  const lines = rawLines.map((line) => line.replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
  const haystack = lines.join("\n");
  const lower = haystack.toLowerCase();

  let idType = "";
  let idNumber = "";
  let confidence = 0;

  if (/aadhaar|unique identification|uidai/i.test(haystack)) {
    idType = "Aadhaar Card";
    const aadhaar = haystack.match(/\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/);
    if (aadhaar) { idNumber = aadhaar[0].replace(/\s/g, " "); confidence = 0.95; }
  }
  if (!idNumber && /income tax|permanent account|pan/i.test(haystack)) {
    idType = "PAN Card";
    const pan = haystack.match(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/);
    if (pan) { idNumber = pan[0]; confidence = 0.95; }
  }
  if (!idNumber && /passport|republic of india/i.test(haystack)) {
    idType = "Passport";
    const passport = haystack.match(/\b[A-Z][0-9]{7}\b/) || haystack.match(/\b[A-Z]{2}[0-9]{6,7}\b/);
    if (passport) { idNumber = passport[0]; confidence = 0.9; }
  }
  if (!idNumber && /(driving licence|driving license|transport|dl no|mh\d|ka\d)/i.test(haystack)) {
    idType = "Driving License";
    const dl = haystack.match(/\b[A-Z]{2}[0-9]{2}[0-9]{4}[0-9]{7}\b/) || haystack.match(/\b[A-Z]{2}[0-9]{13}\b/) || haystack.match(/\b[A-Z]{2}[ -]?[0-9]{2}[ -]?[0-9]{4}[ -]?[0-9]{7}\b/);
    if (dl) { idNumber = dl[0].replace(/\s/g, ""); confidence = 0.88; }
  }
  if (!idNumber) {
    const generic = haystack.match(/\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/) || haystack.match(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/) || haystack.match(/\b[A-Z][0-9]{7}\b/);
    if (generic) { idNumber = generic[0]; confidence = 0.55; idType = idType || "National ID"; }
  }

  const dobRaw = labelValue(lines, ["date of birth", "dob", "d.o.b", "birth"]) || (haystack.match(/\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b/) || [])[0] || "";
  const dob = normalizeDob(clean(dobRaw));
  const gender = (labelValue(lines, ["gender"]) || (haystack.match(/\b(male|female|transgender)\b/i) || [])[0] || "").toLowerCase();
  let name = labelValue(lines, ["name", "given name", "surname", "full name"]);
  if (!name && idType === "PAN Card") {
    name = lines.find((line) => /^[A-Z][A-Z .]{4,40}$/.test(line) && !/income tax|permanent account|father/i.test(line)) || "";
  }
  if (!name) {
    name = lines.find((line) => /^[A-Za-z][A-Za-z .'-]{4,40}$/.test(line) && line.split(" ").length >= 2 && !/government|india|republic|passport|address|identity|aadhaar|income|tax|date|birth|gender/i.test(line)) || "";
  }
  const address = addressAfterLabel(lines) || labelValue(lines, ["address"]);

  return {
    idType: idType || "National ID",
    name: name ? titleCase(clean(name)) : "",
    idNumber: clean(idNumber),
    dob,
    address: clean(address),
    gender: gender ? titleCase(gender) : "",
    confidence,
  };
}
