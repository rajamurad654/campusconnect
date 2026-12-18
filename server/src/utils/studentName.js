export function normalizeStudentName(name) {
  return String(name)
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function namesMatch(candidate, officialName) {
  return normalizeStudentName(candidate) === normalizeStudentName(officialName);
}
