import { hashSync } from "bcryptjs";

const seedPlan = {
  organization: "Northstar Events",
  users: [
    "admin@northstar.events",
    "staff@northstar.events",
    "speaker@northstar.events",
    "attendee@northstar.events",
  ],
  events: ["spring-innovation-summit", "ops-leadership-forum"],
};

console.log("Learning-mode seed plan");
console.log(JSON.stringify(seedPlan, null, 2));
console.log("");
console.log(
  "This file represents the seed entrypoint that would normally populate Prisma-backed data.",
);
console.log(
  "Dependency installation and DB execution were intentionally skipped, so the seed is documented instead of run.",
);
console.log("");
console.log("Example seeded password hash for local demo users:");
console.log(hashSync("Password123!", 10));
