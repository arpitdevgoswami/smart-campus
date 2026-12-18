
```markdown
# Progress Log

## Day 1 — Dec 18, 2026
- [x] Next.js app created
- [x] Tailwind + shadcn/ui installed
- [x] Prisma 6 + SQLite initialized (downgraded from Prisma 8 for stability)
- [x] Folder skeleton created
- [x] Root `app/` moved into `src/app/` (fixed duplicate app dir)
- [x] tsconfig `@/*` alias pointing at `./src/*`
- [x] Landing page + `/login` + `/dashboard` placeholders working
- [x] `src/lib/db.ts` Prisma singleton created

## Tomorrow (Day 2 — Dec 19)
1. Full 14-table Prisma schema
2. Write `prisma/seed.ts` generating 500 students
3. Run seed, verify with `npx prisma studio`