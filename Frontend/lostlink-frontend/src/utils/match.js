// Quick on-device "smart match": scores how alike a lost and a found report are.
// It needs no API key, so suggestions work even when the AI service is off.
const STOP = new Set([
  "the", "and", "with", "for", "near", "this", "that", "was", "has", "have",
  "very", "one", "from", "its", "are", "had", "got", "left", "lost", "found",
]);

const words = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP.has(word));

const toSet = (item) =>
  new Set(words(`${item.itemName} ${item.itemName} ${item.description}`));

export function matchScore(a, b) {
  const setA = toSet(a);
  const setB = toSet(b);
  if (!setA.size || !setB.size) return 0;

  let shared = 0;
  setA.forEach((word) => {
    if (setB.has(word)) shared += 1;
  });

  let score = (shared / Math.min(setA.size, setB.size)) * 55;

  if (
    a.category &&
    b.category &&
    a.category.toLowerCase() === b.category.toLowerCase()
  ) {
    score += 25;
  }

  const placeA = new Set(words(a.location));
  if (words(b.location).some((word) => placeA.has(word))) score += 12;

  const dayA = new Date(a.dateReported).getTime();
  const dayB = new Date(b.dateReported).getTime();
  if (!Number.isNaN(dayA) && !Number.isNaN(dayB)) {
    if (Math.abs(dayA - dayB) <= 14 * 86400000) score += 8;
  }

  return Math.min(100, Math.round(score));
}

export function findMatches(item, allItems, limit = 3) {
  const wanted = String(item.itemType).toUpperCase() === "LOST" ? "FOUND" : "LOST";

  return allItems
    .filter(
      (other) =>
        String(other.itemType).toUpperCase() === wanted &&
        String(other.status).toUpperCase() !== "RESOLVED",
    )
    .map((other) => ({ item: other, score: matchScore(item, other) }))
    .filter((entry) => entry.score >= 35)
    .sort((x, y) => y.score - x.score)
    .slice(0, limit);
}

// The backend asks Gemini for "SCORE: n / REASON: text"; fall back gracefully.
export function parseAiResult(text) {
  const score = /SCORE:\s*(\d{1,3})/i.exec(text || "");
  const reason = /REASON:\s*([\s\S]*)/i.exec(text || "");
  return {
    score: score ? Math.min(100, Number(score[1])) : null,
    reason: (reason ? reason[1] : text || "").trim(),
  };
}

export const formatDate = (value) => {
  if (!value) return "Date not provided";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

export const isType = (item, type) =>
  String(item?.itemType || "").toUpperCase() === type;

export const isResolved = (item) =>
  String(item?.status || "").toUpperCase() === "RESOLVED";
