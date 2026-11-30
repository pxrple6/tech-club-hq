// Club rules + a word filter so posts stay within school guidelines.
// The filter checks names, project titles, reflections and guestbook
// messages before they're saved. firestore.rules repeats the main words,
// so the filter can't be skipped by editing the page.
//
// To block another word, add it to one of the lists below (lowercase).
// Add strong words that should never appear, even inside other words, to
// ANYWHERE. Add short words that are fine inside other words
// (like "ass" in "class") to WHOLE_WORD.

export const CLUB_RULES = [
  ["Be kind", "No bullying, mean comments, or making fun of anyone's work, looks or background."],
  ["Keep it clean", "No swearing, slurs, or rude or sexual content, in English, Hindi or any other language. Not even with ***, sp3lling tricks or abbreviations."],
  ["Post your own work", "Only upload projects you made. Credit tutorials, friends or code you borrowed in your reflection: that's IB academic honesty."],
  ["Keep personal info private", "No phone numbers, home addresses, passwords, or anyone else's private details."],
  ["Screenshots of code only", "No photos of people without their permission, and nothing you wouldn't show a teacher."],
  ["No spam", "No ads, chain messages, or posting the same thing again and again."],
  ["Moderators can remove posts", "Club leaders can delete anything that breaks these rules. You can delete your own posts any time."],
];

const ANYWHERE = [
  "fuck", "fuk", "fck", "shit", "bitch", "cunt", "nigga", "nigger", "faggot", "retard", "motherf", "dickhead", "jackass", "bullshit",
  "porn", "nudes", "whore", "slut", "rapist",
  "chutiy", "chootiy", "bhenchod", "behenchod", "bhanchod", "madarchod", "maderchod", "bhosd", "bhosad", "gaandu",
];
const WHOLE_WORD = [
  "ass", "asses", "asshole", "arse", "dick", "dicks", "cock", "pussy", "bastard", "boob", "boobs", "tits", "penis", "vagina", "sexy", "horny",
  "wtf", "stfu", "fml", "kys", "milf", "dildo",
  "bsdk", "lund", "chod", "randi", "gandu", "lavda", "lawda", "lauda", "lodu", "loda", "lawde", "kutta", "kutti", "harami", "kamina", "kamini", "saala", "sala", "tatti",
];

// undo common tricks: f.u.c.k, sh1t, b!tch, fuuuck
function normalise(text) {
  return String(text).toLowerCase()
    .replace(/[0@4]/g, (c) => ({ 0: "o", "@": "a", 4: "a" }[c]))
    .replace(/[1!|]/g, "i").replace(/3/g, "e").replace(/[5$]/g, "s").replace(/7/g, "t")
    .replace(/(.)\1{2,}/g, "$1$1");
}

// Returns null if the text is fine, or a friendly reason if it isn't.
const NOPE = "That has a word that isn't allowed in the club. Keep it clean ✦";
export function checkText(text) {
  const raw = String(text ?? "");
  const t = normalise(raw);
  const tokens = t.split(/\s+/).filter(Boolean);
  // also check spaced-out words like "f u c k" by joining runs of single letters
  const joined = t.replace(/\b([a-z])\s+(?=[a-z]\b)/g, "$1");
  const pieces = [...tokens, ...joined.split(/\s+/)].map((w) => w.replace(/[^a-z]/g, ""));
  if (pieces.some((w) => ANYWHERE.some((bad) => w.includes(bad)))) return NOPE;
  const words = t.split(/[^a-z]+/);
  if (words.some((w) => WHOLE_WORD.includes(w))) return NOPE;
  if (/\b[fsbcd]\*+[a-z]{1,3}\b/.test(t)) return "No swearing, even with *** in it ✦";
  const phone = (raw.match(/\+?\d[\d\s().-]{8,}\d/g) || []).some((m) => m.replace(/\D/g, "").length >= 10);
  if (phone) return "That looks like a phone number. Keep personal info private ✦";
  if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(raw)) return "That looks like an email address. Keep personal info private ✦";
  return null;
}

// The words firestore.rules also blocks (lowercase, as a regex group).
export const SERVER_WORDS = ["fuck", "shit", "bitch", "cunt", "nigg", "fagg", "retard", "porn", "whore", "slut", "chutiy", "bhenchod", "behenchod", "madarchod", "bhosd"];
