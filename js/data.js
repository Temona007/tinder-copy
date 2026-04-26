/**
 * Finder – demo data (no backend for MVP)
 */
const DEMO_USERS = [
  {
    id: "u1",
    name: "Morgan",
    age: 28,
    emoji: "🧑",
    bio: "Coffee, code, and weekend hikes. Looking for good conversation.",
    email: "morgan@finder.app",
    isAdmin: false,
  },
  {
    id: "u2",
    name: "Riley",
    age: 26,
    emoji: "👩",
    bio: "Design & vinyl records. Swipe right if you can recommend a good podcast.",
    email: "riley@finder.app",
    isAdmin: false,
  },
  {
    id: "u3",
    name: "Jordan",
    age: 30,
    emoji: "🧔",
    bio: "Runner. Always up for a food truck crawl downtown.",
    email: "jordan@finder.app",
    isAdmin: false,
  },
  {
    id: "u4",
    name: "Casey",
    age: 24,
    emoji: "👨‍🦰",
    bio: "Photography + matcha. Let’s find the best light together.",
    email: "casey@finder.app",
    isAdmin: false,
  },
  {
    id: "u5",
    name: "Avery",
    age: 29,
    emoji: "🦊",
    bio: "Night owl. Ask me about obscure trivia.",
    email: "avery@finder.app",
    isAdmin: false,
  },
  {
    id: "u6",
    name: "Quinn",
    age: 27,
    emoji: "👩‍🦱",
    bio: "Yoga, bread baking, and bad puns. Certified gentle human.",
    email: "quinn@finder.app",
    isAdmin: false,
  },
  {
    id: "admin",
    name: "Admin",
    age: 0,
    emoji: "🛡️",
    bio: "Finder support – reviews reports and keeps the community safe.",
    email: "admin@finder.app",
    isAdmin: true,
  },
];

/** Seed intro messages for some demo matches (key = other user id) */
const SEED_CHATS = {
  u2: [
    { from: "u2", text: "Hey! Loved your profile — still into vinyl?", ts: 0 },
  ],
  u3: [
    { from: "me", text: "Are you free for a run this weekend?", ts: 0 },
    { from: "u3", text: "Saturday morning works for me 🏃", ts: 0 },
  ],
};

function userById(id) {
  return DEMO_USERS.find((u) => u.id === id) || null;
}
