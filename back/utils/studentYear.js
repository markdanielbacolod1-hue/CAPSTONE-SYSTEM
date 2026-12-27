function isThirdYear(value) {
  return /^(?:3|3rd|third)(?:\s+year)?$/i.test(String(value || "").trim());
}

function normaliseFullName(value) {
  return String(value || "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("en-US");
}

module.exports = { isThirdYear, normaliseFullName };
