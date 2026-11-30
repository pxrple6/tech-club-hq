// ============================================================
//  IBDP TECH CLUB — settings you can change
// ============================================================

// 1) Paste your Firebase web config here (Firebase console →
//    Project settings → General → Your apps → Web app → Config).
//    While this is left as null, the site shows a "setup needed" screen.
// (This isn't a secret: security comes from firestore.rules, see the README.)
export const firebaseConfig = {
  apiKey: "AIzaSyA1c7A7aXlaaYCgPmhSVCPqUoJ0cuRd71A",
  authDomain: "tech-club-36e3f.firebaseapp.com",
  projectId: "tech-club-36e3f",
  storageBucket: "tech-club-36e3f.firebasestorage.app",
  messagingSenderId: "980096196846",
  appId: "1:980096196846:web:e1c962f39c1be0445d13ff",
};
/* Format example:
export const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "tech-club-hq.firebaseapp.com",
  projectId: "tech-club-hq",
  storageBucket: "tech-club-hq.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abc123"
};
*/

// 2) Points for each kind of project.
//    IMPORTANT: if you change these, change the same numbers in
//    firestore.rules too, or uploads will be rejected.
export const PROJECT_TYPES = {
  week1_story:   { label: "Week 1 · Haunted Canteen story", points: 20 },
  hacklet:       { label: "Week 2 · Hacklet bookmarklet",    points: 30 },
  visual_novel:  { label: "Week 3 · Visual novel",           points: 30 },
  portfolio:     { label: "Week 4 · Portfolio website",      points: 40 },
  side_quest:    { label: "Side quest · anything else",      points: 10 },
};

// A reflection of at least this many characters earns bonus points.
export const REFLECTION_BONUS = { minChars: 200, points: 5 };

// 3) Bonbon the pet. It is fully fed after every project upload and
//    loses health steadily until it reaches 0 after this many hours.
export const PET_LIFESPAN_HOURS = 168; // 7 days

// 4) Club name shown on the site.
export const CLUB_NAME = "IBDP Tech Club";

// 5) Moderators: club leaders who can delete ANY post that breaks the club
//    rules. Add their Firebase user IDs (Firebase console → Authentication →
//    Users → "User UID" column), e.g. ["AbC123..."]. Put the same IDs in
//    firestore.rules too (the isMod function near the top).
export const MODERATORS = [];
