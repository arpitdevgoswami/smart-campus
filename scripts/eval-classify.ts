import { classifyComplaint } from "../src/lib/ai-classify";

const TEST_CASES: Array<{ title: string; description: string; expected: string }> = [
  // ELECTRICAL (3)
  { title: "Fan not working in Room 101", description: "Ceiling fan stopped rotating, switch has power", expected: "ELECTRICAL" },
  { title: "Light flickering in corridor", description: "Tube light blinking on and off, wiring may be loose", expected: "ELECTRICAL" },
  { title: "Socket not working", description: "Wall socket in Lab 2 has no power output", expected: "ELECTRICAL" },

  // PLUMBING (3)
  { title: "Leaking tap in washroom", description: "Water continuously dripping from tap near sink", expected: "PLUMBING" },
  { title: "Toilet flush not working", description: "Flush mechanism broken, water not draining", expected: "PLUMBING" },
  { title: "Water cooler leaking", description: "Water pooling under the cooler, drain issue", expected: "PLUMBING" },

  // FURNITURE (3)
  { title: "Broken chair in classroom", description: "Chair backrest detached, leg cracked", expected: "FURNITURE" },
  { title: "Door lock jammed", description: "Classroom door lock won't open with key", expected: "FURNITURE" },
  { title: "Desk drawer stuck", description: "Lab desk drawer won't slide, broken runner", expected: "FURNITURE" },

  // EQUIPMENT (3)
  { title: "Projector not displaying", description: "Projector in Lab A shows no signal when laptop connected", expected: "EQUIPMENT" },
  { title: "AC not cooling", description: "Air conditioner running but not cooling, possible gas leak", expected: "EQUIPMENT" },
  { title: "Printer jammed", description: "Office printer shows paper jam error even after clearing", expected: "EQUIPMENT" },

  // STRUCTURAL (2)
  { title: "Crack in classroom wall", description: "Visible crack developing on the north wall", expected: "STRUCTURAL" },
  { title: "Ceiling plaster falling", description: "Plaster peeling off ceiling tiles in Block B", expected: "STRUCTURAL" },

  // NETWORK (2)
  { title: "Wi-Fi down in library", description: "No Wi-Fi signal on 2nd floor reading area", expected: "NETWORK" },
  { title: "LAN port dead", description: "Ethernet port in Lab 3 not detecting cable", expected: "NETWORK" },

  // CLEANING (2)
  { title: "Room not cleaned", description: "Classroom 204 has not been cleaned for 3 days", expected: "CLEANING" },
  { title: "Garbage not collected", description: "Bin outside cafeteria overflowing for two days", expected: "CLEANING" },

  // SAFETY (2)
  { title: "Exposed electrical wire", description: "Live wire visible on wall in Block A - safety hazard", expected: "SAFETY" },
  { title: "Unstable railing", description: "Staircase railing is loose and wobbling, safety concern", expected: "SAFETY" },
];

async function run() {
  console.log("Running AI classification evaluation on 20 labelled cases...\n");

  let correct = 0;
  const rows: any[] = [];

  for (let i = 0; i < TEST_CASES.length; i++) {
    const tc = TEST_CASES[i];
    try {
      const r = await classifyComplaint({
        title: tc.title,
        description: tc.description,
        location: null,
      });
      const ok = r.category === tc.expected;
      if (ok) correct++;
      rows.push({
        n: i + 1,
        title: tc.title,
        expected: tc.expected,
        predicted: r.category,
        confidence: r.confidence,
        reasoning: r.reasoning,
        correct: ok,
      });
      console.log(
        `${String(i + 1).padStart(2)}. [${ok ? "✓" : "✗"}] "${tc.title}" → ${r.category} (${Math.round(r.confidence * 100)}%) — expected ${tc.expected}`
      );
    } catch (err) {
      console.error(`${i + 1}. ERROR:`, err);
      rows.push({ n: i + 1, ...tc, predicted: "ERROR", correct: false });
    }
  }

  const accuracy = (correct / TEST_CASES.length) * 100;
  console.log(`\nAccuracy: ${correct}/${TEST_CASES.length} = ${accuracy.toFixed(1)}%`);
  console.log("\nCopy this into docs/ai-evaluation/classification.md:\n");
  console.log("| # | Title | Expected | Predicted | Confidence | Correct |");
  console.log("|---|---|---|---|---|---|");
  for (const r of rows) {
    console.log(
      `| ${r.n} | ${r.title} | ${r.expected} | ${r.predicted} | ${
        r.confidence ? Math.round(r.confidence * 100) + "%" : "—"
      } | ${r.correct ? "✓" : "✗"} |`
    );
  }
}

run().catch(console.error);