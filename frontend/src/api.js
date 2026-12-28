const API_URL = "http://localhost:4000/api";

export async function getTrips() {
    const res = await fetch(`${API_URL}/trips`);
    if (!res.ok) throw new Error("Errore nel recupero dei viaggi");
    return res.json();
}

export async function getTripById(id) {
    const res = await fetch(`${API_URL}/trips/${id}`);
    if (!res.ok) throw new Error("Errore nel recupero del dettaglio viaggio");
    return res.json();
}

export async function generateTrip(payload) {
    const res = await fetch(`${API_URL}/trips/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Errore nella generazione");
    return data;
}