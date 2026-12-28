const ALLOWED_SLOTS = new Set(["mattina", "pomeriggio", "sera"]);

function extractJsonText(content) {
    if (typeof content === "string") return content;
    if (Array.isArray(content)) {
        return content
            .map((part) => (typeof part === "string" ? part : part?.text || ""))
            .join("");
    }
    return "";
}

export async function generateTripWithAI({ destination, daysCount, pace, interests }) {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
        throw new Error("OPENROUTER_API_KEY mancante in .env");
    }

    const model = process.env.OPENROUTER_MODEL || "google/gemini-2.5-flash";
    const startTime = Date.now();

    const prompt = `
Sei un assistente di viaggio. Crea un itinerario in italiano per:
- Destinazione: ${destination}
- Numero di giorni: ${daysCount}
- Ritmo: ${pace}
- Interessi: ${interests.length ? interests.join(", ") : "generale"}

Rispondi SOLO con JSON valido (nessun testo prima o dopo, nessun markdown), con questa struttura esatta:
{
  "title": "Titolo breve del viaggio",
  "days": [
    {
      "day_number": 1,
      "items": [
        {
          "time_slot": "mattina",
          "title": "Nome tappa",
          "description": "Breve descrizione pratica",
          "category": "cultura",
          "rain_alternative": "Alternativa al chiuso se piove"
        }
      ]
    }
  ]
}

Regole:
- Crea esattamente ${daysCount} oggetti in "days" (day_number da 1 a ${daysCount}).
- "time_slot" può essere solo "mattina", "pomeriggio" o "sera".
- Non includere prezzi o budget.
`.trim();

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000); // 25 secondi

    let response;
    try {
        response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            signal: controller.signal, // <--- questo collega il timeout alla chiamata
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "http://localhost:4000",
                "X-Title": process.env.OPENROUTER_APP_NAME || "AI Trip Planner",
            },
            body: JSON.stringify({
                model,
                temperature: 0.7,
                max_tokens: 1800,
                response_format: { type: "json_object" },
                messages: [
                    {
                        role: "system",
                        content: "Rispondi esclusivamente con JSON valido conforme allo schema richiesto.",
                    },
                    { role: "user", content: prompt },
                ],
            }),
        });
    } catch (err) {
        if (err.name === "AbortError") {
            throw new Error("Timeout: OpenRouter ha impiegato più di 25 secondi");
        }
        throw err;
    } finally {
        clearTimeout(timeoutId);
    }

    const latencyMs = Date.now() - startTime;

    if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Errore OpenRouter (${response.status}):${errText}`);
    }

    const data = await response.json();
    const rawText = extractJsonText(data?.choices?.[0]?.message?.content);
    const tokensUsed = data?.usage?.total_tokens ?? null;

    if (!rawText) {
        throw new Error("Risposta AI vuota");
    }

    let parsed;
    try {
        parsed = JSON.parse(rawText);
    } catch {
        throw new Error("Il modello non ha restituito JSON valido");
    }

    if (!parsed || !Array.isArray(parsed.days) || parsed.days.length === 0) {
        throw new Error("Struttura JSON AI non valida: manca 'days'");
    }

    const normalizedDays = parsed.days.map((day, idx) => {
        const dayNumber = Number(day.day_number) || idx + 1;
        const items = Array.isArray(day.items) ? day.items : [];

        const normalizedItems = items.map((item, itemIdx) => ({
            day_number: dayNumber,
            time_slot: ALLOWED_SLOTS.has(item.time_slot) ? item.time_slot : "mattina",
            title: String(item.title || "Tappa senza titolo").slice(0, 180),
            description: String(item.description || ""),
            category: String(item.category || "generale").slice(0, 50),
            rain_alternative: item.rain_alternative
                ? String(item.rain_alternative).slice(0, 255)
                : null,
            sort_order: itemIdx,
        }));

        return { day_number: dayNumber, items: normalizedItems };
    });

    return {
        model: data?.model || model,
        latencyMs,
        tokensUsed,
        plan: {
            title: String(parsed.title || `Viaggio a ${destination}`).slice(0, 160),
            days: normalizedDays,
        },
    };
}