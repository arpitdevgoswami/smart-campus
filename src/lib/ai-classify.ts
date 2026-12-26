import Groq from "groq-sdk";

const CATEGORIES = [
  "ELECTRICAL",
  "PLUMBING",
  "FURNITURE",
  "EQUIPMENT",
  "STRUCTURAL",
  "NETWORK",
  "CLEANING",
  "SAFETY",
] as const;

export type AICategory = (typeof CATEGORIES)[number];

export type ClassifyResult = {
  category: AICategory | "OTHER";
  confidence: number;
  reasoning: string;
};

let client: Groq | null = null;
function getClient(): Groq {
  if (!client) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error("GROQ_API_KEY missing from .env");
    client = new Groq({ apiKey });
  }
  return client;
}

export async function classifyComplaint(input: {
  title: string;
  description: string;
  location?: string | null;
}): Promise<ClassifyResult> {
  const prompt = `You are a campus facility complaint classifier. Classify this complaint into exactly ONE category from the list below.

Categories: ${CATEGORIES.join(", ")}

Definitions:
- ELECTRICAL: lights, fans, wiring, switches, sockets, power issues, generators
- PLUMBING: leaks, taps, toilets, drainage, water supply, water coolers
- FURNITURE: chairs, desks, tables, benches, doors, windows, locks, cupboards
- EQUIPMENT: projectors, AC units, computers, printers, lab instruments, lab apparatus
- STRUCTURAL: cracks in walls/ceilings/floors, roofs, broken building elements
- NETWORK: Wi-Fi, network connectivity, internet, LAN, ethernet
- CLEANING: dirty rooms, garbage, pest control, housekeeping
- SAFETY: fire hazards, exposed wires, unstable structures, emergencies

Complaint Title: "${input.title}"
Complaint Description: "${input.description}"
Location: "${input.location || "unknown"}"

Return ONLY a valid JSON object with these three keys:
{
  "category": "<one of the categories above>",
  "confidence": <number between 0 and 1>,
  "reasoning": "<one short sentence, max 20 words, explaining why>"
}`;

  const completion = await getClient().chat.completions.create({
    messages: [{ role: "user", content: prompt }],
    model: "openai/gpt-oss-120b",
    temperature: 0.1,
    response_format: { type: "json_object" },
  });

  const text = completion.choices[0]?.message?.content || "{}";
  let parsed: any = {};
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = {};
  }

  const category = CATEGORIES.includes(parsed.category) ? parsed.category : "OTHER";
  const confidence =
    typeof parsed.confidence === "number"
      ? Math.max(0, Math.min(1, parsed.confidence))
      : 0.5;
  const reasoning =
    typeof parsed.reasoning === "string" ? parsed.reasoning.slice(0, 200) : "";

  return { category, confidence, reasoning };
}