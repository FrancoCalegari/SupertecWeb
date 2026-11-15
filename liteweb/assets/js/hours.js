import { apiFetch } from "./api.js";

function format24h(t) {
	if (!t) return "00:00";
	const raw = String(t).trim();
	const match = raw.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(a\.?m\.?|p\.?m\.?)?$/i);
	if (!match) return raw;
	let hh = parseInt(match[1], 10);
	const mm = match[2];
	const period = match[3] ? match[3].replace(/\./g, "").toLowerCase() : "";
	if (period === "pm" && hh < 12) hh += 12;
	if (period === "am" && hh === 12) hh = 0;
	hh = Math.max(0, Math.min(23, hh));
	return `${String(hh).padStart(2, "0")}:${mm}`;
}

document.addEventListener("DOMContentLoaded", async () => {
	const statusContainer = document.getElementById("status-container");
	const scheduleGrid = document.querySelector(".schedule-grid");

	if (!statusContainer || !scheduleGrid) return;

	try {
		const res = await apiFetch("/api/horarios");
		const horarios = await res.json(); // Array de objetos {day, open, close, closed}

		// 1. Renderizar Grilla
		scheduleGrid.innerHTML = "";
		horarios.forEach((h) => {
			const item = document.createElement("div");
			item.className = `schedule-item ${h.closed ? "closed" : ""}`;

			let timeText = "Cerrado";
			if (!h.closed && h.open && h.close) {
				timeText = `${format24h(h.open)} – ${format24h(h.close)} hs`;
			}

			item.innerHTML = `
                <span class="day">${h.day}</span>
                <span class="time">${timeText}</span>
            `;
			scheduleGrid.appendChild(item);
		});

		// 2. Calcular Estado Actual
		const now = new Date();
		// getDay(): 0=Domingo, 1=Lunes... 6=Sábado
		// Mapeo de getDay() a índice del array (Lunes = 0 ... Domingo = 6)
		let dayIndex = now.getDay() - 1;
		if (dayIndex < 0) dayIndex = 6; // Domingo

		const todaySchedule = horarios[dayIndex];
		const currentMinutes = now.getHours() * 60 + now.getMinutes();

		let isOpen = false;
		if (todaySchedule && !todaySchedule.closed && todaySchedule.open && todaySchedule.close) {
			const [openH, openM] = format24h(todaySchedule.open).split(":").map(Number);
			const [closeH, closeM] = format24h(todaySchedule.close).split(":").map(Number);
			const startMinutes = openH * 60 + openM;
			const endMinutes = closeH * 60 + closeM;

			if (currentMinutes >= startMinutes && currentMinutes < endMinutes) {
				isOpen = true;
			}
		}

		const statusText = document.createElement("p");
		statusText.className = isOpen ? "status-open" : "status-closed";

		if (isOpen) {
			statusText.innerHTML = '<i class="fa-solid fa-store"></i> Abierto ahora';
		} else {
			statusText.innerHTML =
				'<i class="fa-solid fa-store-slash"></i> Cerrado ahora - <a href="https://wa.me/5492615031101" target="_blank">Déjanos un mensaje</a>';
		}

		statusContainer.innerHTML = ""; // Limpiar previo
		statusContainer.appendChild(statusText);
	} catch (err) {
		console.error("Error cargando horarios", err);
		statusContainer.innerHTML = "<p>Horarios no disponibles</p>";
	}
});
