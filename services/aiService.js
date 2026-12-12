const CATEGORIES = [
  "Billing",
  "Technical",
  "Account",
  "Feature Request",
  "General",
];
const FALLBACK = { category: "Uncategorized", suggestedReply: "" };

// Calls Gemini from the backend only, so the key is never exposed to the browser.
exports.analyzeTicket = async (title, description) => {
  if (!process.env.GEMINI_API_KEY) return FALLBACK;

  const model = process.env.AI_MODEL || "gemini-3.7-flash";
  const prompt = `You are a customer support assistant. Read the ticket and respond with ONLY a JSON object in this exact shape:
{"category": "<one of: ${CATEGORIES.join(", ")}>", "suggestedReply": "<polite, helpful reply under 120 words>"  Do NOT claim any action was already taken (no refunds, no account changes). Say the team will review and follow up.}

Ticket title: ${title}
Ticket description: ${description}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          // generationConfig: { responseMimeType: "application/json" },
          generationConfig: {
            responseMimeType: "application/json",
            thinkingConfig: { thinkingBudget: 0 },
          },
        }),
      },
    );
    clearTimeout(timer);

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`AI API responded ${res.status}: ${errBody}`);
    }

    const data = await res.json();
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("") || "";
    const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());

    return {
      category: CATEGORIES.includes(parsed.category)
        ? parsed.category
        : "Uncategorized",
      suggestedReply:
        typeof parsed.suggestedReply === "string" ? parsed.suggestedReply : "",
    };
  } catch (err) {
    console.error("AI analysis failed:", err.message);
    return FALLBACK; // ticket creation must never fail because of the AI
  }
};
