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

function parseModelJson(rawText) {
    // Rimuove eventuali blocchi <think>...</think> prodotti da modelli con reasoning
    let cleaned = rawText.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

    // Rimuove eventuali fence Markdown (```json ... ``` o ``` ... ```)
    const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenceMatch) {
        cleaned = fenceMatch[1].trim();
    }

    const candidates = [cleaned];

    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
        const sliced = cleaned.slice(firstBrace, lastBrace + 1);
        if (sliced !== cleaned) candidates.push(sliced);
        // Rimuove eventuali virgole finali non valide in JSON (es. ", }" o ", ]")
        candidates.push(sliced.replace(/,\s*([}\]])/g, "$1"));
    } else {
        candidates.push(cleaned.replace(/,\s*([}\]])/g, "$1"));
    }

    for (const candidate of candidates) {
        try {
            return JSON.parse(candidate);
        } catch {
            // Prova il prossimo candidato
        }
    }

    return null;
}

const FALLBACK_MODELS = [
    "openrouter/free",
    "liquid/lfm-3-1.7b:free",
    "google/gemma-4-26b-a4b-it:free",
    "google/gemma-4-31b-it:free",
];

function buildModelQueue() {
    const primary = process.env.OPENROUTER_MODEL?.trim();
    const candidates = [primary, ...FALLBACK_MODELS].filter(Boolean);
    return Array.from(new Set(candidates));
}

function shouldTryNextModel(status) {
    return status === 404 || status === 429 || status >= 500;
}

async function callOpenRouter({ apiKey, model, prompt, maxTokens, timeoutMs }) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            signal: controller.signal,
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "http://localhost:4000",
                "X-Title": process.env.OPENROUTER_APP_NAME || "AI Trip Planner",
            },
            body: JSON.stringify({
                model,
                temperature: 0.7,
                max_tokens: maxTokens,
                response_format: { type: "json_object" },
                messages: [
                    {
                        role: "system",
                        content:
                            "Rispondi esclusivamente con JSON valido conforme allo schema richiesto, senza testo aggiuntivo né blocchi markdown.",
                    },
                    { role: "user", content: prompt },
                ],
            }),
        });
        return response;
    } catch (err) {
        if (err.name === "AbortError") {
            const timeoutErr = new Error(
                `Timeout: ${model} ha impiegato più di ${timeoutMs / 1000} secondi`
            );
            timeoutErr.retryable = true;
            throw timeoutErr;
        }
        throw err;
    } finally {
        clearTimeout(timeoutId);
    }
}

export async function generateTripWithAI({ destination, daysCount, pace, interests }) {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
        throw new Error("OPENROUTER_API_KEY mancante in .env");
    }

    const models = buildModelQueue();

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
- Includi esattamente 3 tappe per giorno (mattina, pomeriggio, sera).
- Mantieni ogni "description" concisa (1–2 frasi).
- "time_slot" può essere solo "mattina", "pomeriggio" o "sera".
- Non includere prezzi o budget.
`.trim();

    // Scala max_tokens con il numero di giorni per evitare JSON troncati
    const maxTokens = Math.min(8192, Math.max(2500, daysCount * 700));
    const timeoutMs = 35000;

    let lastError = null;

    for (let i = 0; i < models.length; i += 1) {
        const model = models[i];
        const startTime = Date.now();

        let response;
        try {
            response = await callOpenRouter({
                apiKey,
                model,
                prompt,
                maxTokens,
                timeoutMs,
            });
        } catch (err) {
            lastError = err;
            console.warn(`[aiPlanner] Tentativo fallito su ${model}: ${err.message}`);
            if (err.retryable && i < models.length - 1) continue;
            throw err;
        }

        const latencyMs = Date.now() - startTime;

        if (!response.ok) {
            const errText = await response.text();
            lastError = new Error(`Errore OpenRouter (${response.status}): ${errText}`);
            console.warn(
                `[aiPlanner] ${model} ha risposto HTTP ${response.status}: ${errText.slice(0, 200)}`
            );
            if (shouldTryNextModel(response.status) && i < models.length - 1) {
                continue;
            }
            throw lastError;
        }

        const data = await response.json();
        const choice = data?.choices?.[0];
        const finishReason = choice?.finish_reason;
        const rawText = extractJsonText(choice?.message?.content);
        const tokensUsed = data?.usage?.total_tokens ?? null;

        if (!rawText) {
            lastError = new Error(
                finishReason === "length"
                    ? "Risposta AI troncata prima di generare il JSON (limite max_tokens raggiunto)"
                    : "Risposta AI vuota"
            );
            console.warn(
                `[aiPlanner] ${model} ha restituito risposta vuota (finish_reason=${finishReason})`
            );
            if (i < models.length - 1) continue;
            throw lastError;
        }

        const parsed = parseModelJson(rawText);
        if (!parsed) {
            console.error(
                `[aiPlanner] JSON non valido (model=${data?.model || model}, finish_reason=${finishReason}). Anteprima:`,
                rawText.slice(0, 500)
            );
            lastError =
                finishReason === "length"
                    ? new Error(
                        "La risposta del modello è stata troncata prima di chiudere il JSON. Riprova con meno giorni o un modello con limite token più alto."
                    )
                    : new Error("Il modello non ha restituito JSON valido");
            if (i < models.length - 1) continue;
            throw lastError;
        }

        if (!Array.isArray(parsed.days) || parsed.days.length === 0) {
            lastError = new Error("Struttura JSON AI non valida: manca 'days'");
            console.warn(`[aiPlanner] ${model}: struttura JSON senza 'days'`);
            if (i < models.length - 1) continue;
            throw lastError;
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

    throw lastError || new Error("Nessun modello OpenRouter disponibile al momento.");
}