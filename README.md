# ✈️ AI Trip Planner

Hai in mente una meta ma poca voglia di passare ore tra blog e tab aperte? **AI Trip Planner** ti aiuta a mettere insieme un itinerario giorno per giorno in pochi secondi: scegli dove andare, quanti giorni hai, che ritmo preferisci e cosa ti piace fare. L'AI fa il resto, salva tutto su MySQL e ti prepara persino un piano B se inizia a piovere.

---

## ✨ Cosa puoi fare

- **Creare un itinerario su misura** scegliendo destinazione, durata (da 1 a 14 giorni), ritmo (*rilassato*, *bilanciato* o *intenso*) e interessi (*cibo*, *storia*, *arte*, *natura*, *shopping*, *vita notturna*).
- **Avere sempre un piano B**: ogni tappa suggerisce anche un'alternativa al chiuso in caso di pioggia.
- **Ritrovare i tuoi viaggi salvati** in un archivio ordinato, con ricerca rapida e conteggio delle tappe.
- **Esplorare il programma senza confusione**: vista a timeline con *mattina*, *pomeriggio* e *sera*, più comodi tab per filtrare un singolo giorno.
- **Tenere d'occhio le chiamate AI**: il backend salva automaticamente su MySQL modello usato, tempi di risposta, token e stato di ogni generazione.

---

## 🛠️ Come è costruito

- **Frontend:** React 19 + Vite 8 + CSS custom (pulito e responsive, con `Instrument Serif` e `Plus Jakarta Sans`) + `oxlint`.
- **Backend:** Node.js (ESM) + Express 5 + `cors` + `dotenv`.
- **Database:** MySQL con `mysql2/promise`.
- **AI:** OpenRouter Chat Completions API con risposte in JSON strutturato (di default `google/gemini-2.5-flash`).
- **Package manager:** `pnpm`.

---

## 📁 Un giro tra le cartelle

```text
trip-planner/
├── backend/
│   ├── db/pool.js              # Connessione a MySQL
│   ├── routes/tripsRoutes.js   # Tutte le rotte /api/trips
│   ├── services/aiPlanner.js   # Chiamata a OpenRouter e validazione JSON
│   ├── .env.example            # Template per le variabili d'ambiente
│   ├── package.json
│   └── server.js               # Entry point Express (+ /api/health)
├── database/
│   └── schema.sql              # Tabelle MySQL (trips, itinerary_items, ai_logs)
├── frontend/
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── api.js              # Chiamate verso http://localhost:4000/api
│   │   ├── App.jsx             # Le tre schermate principali
│   │   ├── index.css           # Stili e layout minimal
│   │   └── main.jsx
│   ├── index.html
│   └── vite.config.js
└── package.json
```

---

## 🚀 Come farlo partire in locale

### Prima di iniziare ti servono
- **Node.js** (versione LTS)
- **pnpm** (`>= 11`)
- **MySQL** attivo sul tuo computer (o raggiungibile in rete)
- Una **API key di OpenRouter**

### 1. Prepara il database

Importa lo schema per creare il database `trip_planner_ai` e tutte le tabelle:

```bash
mysql -u root -p < database/schema.sql
```

Troverai tre tabelle:
- `trips` — i dati principali del viaggio (titolo, destinazione, giorni, ritmo e interessi in JSON).
- `itinerary_items` — le singole tappe collegate al viaggio (`ON DELETE CASCADE`).
- `ai_logs` — il registro delle chiamate AI (modello, latenza, token, stato ed eventuali errori).

> 💡 **Piccolo promemoria sullo schema:** al momento `backend/routes/tripsRoutes.js` legge la vista `v_trips_summary` (con `interests` e `items_count`), mentre in `database/schema.sql` è definita `v_trips_budget_summary`. Se parti da un DB nuovo, ricordati di creare `v_trips_summary` o di allineare la query così `GET /api/trips` fila liscio!

### 2. Avvia il backend

Installa i pacchetti e crea il tuo file `.env`:

```bash
cd backend
pnpm install
cp .env.example .env
```

Apri `backend/.env` e inserisci i tuoi dati (non committarlo mai su Git!):

```env
PORT=4000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=la_tua_password_mysql
DB_NAME=trip_planner_ai

OPENROUTER_API_KEY=la_tua_api_key
OPENROUTER_MODEL=google/gemini-2.5-flash
OPENROUTER_SITE_URL=http://localhost:5173
OPENROUTER_APP_NAME=AI Trip Planner
```

Poi lancia il server:

```bash
node server.js
```

Lo trovi su `http://localhost:4000`. Se vuoi verificare subito che MySQL risponda, apri `http://localhost:4000/api/health`.

### 3. Avvia il frontend

In un altro terminale:

```bash
cd frontend
pnpm install
pnpm dev
```

Apri `http://localhost:5173` nel browser ed è fatta! Il frontend parla già con `http://localhost:4000/api` tramite `frontend/src/api.js`.

---

## 🧰 Comandi comodi (frontend)

Dalla cartella `frontend/`:

- `pnpm dev` — avvia il server di sviluppo Vite.
- `pnpm build` — genera la build pronta per la produzione in `dist/`.
- `pnpm preview` — ti fa provare in locale la build generata.
- `pnpm lint` — controlla il codice con `oxlint`.

---

## 🔌 API disponibili

### `GET /api/health`
Un rapido check per vedere se server e database sono online:

```json
{ "ok": true, "db": "connected" }
```

### `GET /api/trips`
Ritorna tutti i viaggi salvati, dal più recente al meno recente.

### `GET /api/trips/:id`
Ritorna il dettaglio di un viaggio specifico con le sue tappe (`items`) ordinate per giorno e ordine.

### `POST /api/trips/generate`
Chiede all'AI di creare l'itinerario, salva tutto in una transazione su `trips`, `itinerary_items` e `ai_logs`, e ti risponde con il nuovo viaggio (`201 Created`).

Esempio di body da inviare:

```json
{
  "destination": "Lisbona",
  "days_count": 3,
  "pace": "bilanciato",
  "interests": ["cibo", "storia"]
}
```

- `destination`: obbligatoria
- `days_count`: numero intero tra `1` e `14`
- `pace`: `"rilassato"`, `"bilanciato"` o `"intenso"` (default `"bilanciato"`)
- `interests`: lista di interessi (opzionale)

Esempio di risposta:

```json
{
  "id": 1,
  "title": "Tre giorni tra vicoli e sapori di Lisbona",
  "destination": "Lisbona",
  "days_count": 3,
  "pace": "bilanciato",
  "interests": ["cibo", "storia"],
  "ai_meta": {
    "model": "google/gemini-2.5-flash",
    "latency_ms": 2340,
    "tokens_used": 980
  },
  "days": [
    {
      "day_number": 1,
      "items": [
        {
          "day_number": 1,
          "time_slot": "mattina",
          "title": "Alfama e Belvedere di Santa Luzia",
          "description": "Passeggiata tra i vicoli storici con vista sul Tago.",
          "category": "cultura",
          "rain_alternative": "Museo del Fado",
          "sort_order": 0
        }
      ]
    }
  ]
}
```

---

## 📝 Due cose da tenere a mente

- Le chiamate verso OpenRouter in `aiPlanner.js` hanno un **timeout di 25 secondi**: se l'AI ci mette troppo, la richiesta si interrompe in modo pulito.
- I file `.env` sono esclusi tramite `.gitignore`, così API key e password restano al sicuro sul tuo PC.

Buon viaggio (e buon codice)! 🌍
