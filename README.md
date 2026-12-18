# Smart Campus Management & Intelligent Operations Platform

**Problem Statement:** PS-01 — Software-based unified campus operations with an intelligence layer.

## Vision
One platform for attendance, fees, maintenance tickets, and operations — with a KPI engine, explainable alerts, and a natural-language chatbot on top of operational data.

## Status
Solo build · Day 1 of 33 · Feature freeze Jan 15, 2027

## Stack
- Next.js 14 (App Router, TypeScript)
- Tailwind CSS + shadcn/ui
- Prisma 6 + SQLite (dev)
- Recharts
- NextAuth (coming Day 3)
- Groq / OpenAI for chatbot (coming Day 23)

## Quick start
```bash
npm install
npx prisma migrate dev
npm run dev