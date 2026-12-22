import {
	DEFAULT_CATALOG_INFO,
	INITIAL_SWITCH_GAMES,
	catalogDedupeKey,
	dedupeCatalogRows,
	escHtml,
	loadCatalogConfig,
	normalizeText,
	resolveCanonicalTitle,
	resolveGameFormat,
	resolveGameImg,
	resolveGamePrice,
	spiderSelect,
} from "./juegos-shared.js?v=1.1.5";

const STORAGE_KEY = "supertec_juegos_seleccion_v1";

const state = {
	games: [],
	config: { ...DEFAULT_CATALOG_INFO },
	activeConsole: "Nintendo Switch",
	searchQuery: "",
	selectedOnly: false,
	selectedKeys: new Set(),
};

const els = {
	catalogTitle: document.getElementById("catalog-title"),
	catalogSubtitle: document.querySelector(".search-subtitle"),
	headerTag: document.querySelector(".header-tag"),
	consoleTabs: document.getElementById("console-tabs"),
	searchInput: document.getElementById("game-search"),
	clearSearchBtn: document.getElementById("clear-search"),
	resultsCount: document.getElementById("results-count"),
	toggleSelectedBtn: document.getElementById("toggle-selected-only"),
	chipSelectedCount: document.getElementById("chip-selected-count"),
	grid: document.getElementById("games-grid"),
	emptyState: document.getElementById("empty-state"),
	emptyQueryText: document.getElementById("empty-query-text"),
	emptyWaLink: document.getElementById("empty-wa-link"),
	orderBar: document.getElementById("order-bar"),
	barCount: document.getElementById("bar-count"),
	barTitle: document.getElementById("bar-title"),
	barSubtitle: document.getElementById("bar-subtitle"),
	openReviewBtn: document.getElementById("open-review-btn"),
	sendWaDirectBtn: document.getElementById("send-wa-direct"),
	dialog: document.getElementById("order-dialog"),
	closeDialogBtn: document.getElementById("close-dialog-btn"),
	selectedList: document.getElementById("selected-list"),
	orderNote: document.getElementById("order-note"),
	clearSelectionBtn: document.getElementById("clear-selection-btn"),
	confirmWaBtn: document.getElementById("confirm-wa-btn"),
};

function gameKey(game) {
	return catalogDedupeKey(game.plataforma || "Nintendo Switch", game.titulo);
}

function loadSavedSelection() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		const arr = raw ? JSON.parse(raw) : [];
		if (Array.isArray(arr)) {
			state.selectedKeys = new Set(arr.filter((k) => typeof k === "string"));
		}
	} catch {
		state.selectedKeys = new Set();
	}
}

function saveSelection() {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify([...state.selectedKeys]));
	} catch {
		// Ignorar en navegación privada restringida
	}
}

function getConsoles() {
	const counts = new Map();
	for (const g of state.games) {
		const plat = (g.plataforma || "Nintendo Switch").trim();
		counts.set(plat, (counts.get(plat) || 0) + 1);
	}
	// Priorizar Nintendo Switch primero, luego orden alfabético
	return [...counts.entries()].sort((a, b) => {
		if (a[0] === "Nintendo Switch") return -1;
		if (b[0] === "Nintendo Switch") return 1;
		return a[0].localeCompare(b[0], "es");
	});
}

function resolveInitialConsole() {
	const consoles = getConsoles().map(([name]) => name);
	if (!consoles.length) return "Nintendo Switch";
	const param = new URLSearchParams(window.location.search).get("consola");
	if (param) {
		const normParam = normalizeText(param);
		const match = consoles.find(
			(c) => normalizeText(c) === normParam || normalizeText(c).includes(normParam)
		);
		if (match) return match;
	}
	return consoles.includes("Nintendo Switch") ? "Nintendo Switch" : consoles[0];
}

function formatConsoleLabel(name) {
	return name === "Nintendo Switch"
		? state.config.switch_etiqueta || "Nintendo Switch · Magia"
		: name;
}

function applyCatalogConfig() {
	if (els.catalogTitle) els.catalogTitle.textContent = state.config.titulo;
	if (els.catalogSubtitle) els.catalogSubtitle.textContent = state.config.subtitulo;
	if (els.headerTag) {
		els.headerTag.innerHTML = `<i class="fa-solid fa-gamepad" aria-hidden="true"></i> ${escHtml(
			state.config.etiqueta_header
		)}`;
	}
	if (els.orderNote && state.config.nota_placeholder) {
		els.orderNote.placeholder = state.config.nota_placeholder;
	}
}

function renderConsoleTabs() {
	const consoles = getConsoles();
	els.consoleTabs.innerHTML = consoles
		.map(([name, count]) => {
			const isActive = name === state.activeConsole;
			return `
				<button
					type="button"
					role="tab"
					class="console-tab ${isActive ? "active" : ""}"
					aria-selected="${isActive}"
					data-console="${escHtml(name)}"
				>
					<span>${escHtml(formatConsoleLabel(name))}</span>
					<span class="console-count">${count}</span>
				</button>`;
		})
		.join("");
}

function matchesQuery(game, normQuery) {
	if (!normQuery) return true;
	const formato = resolveGameFormat(game);
	const haystack = normalizeText(`${game.titulo} ${formato}`);
	if (haystack.includes(normQuery)) return true;
	// Permitir coincidencias sin espacios (ej. "fc26" -> "FC 26")
	const compactHaystack = haystack.replace(/\s+/g, "");
	const compactQuery = normQuery.replace(/\s+/g, "");
	return compactHaystack.includes(compactQuery);
}

function getFilteredGames() {
	const normQuery = normalizeText(state.searchQuery);
	return state.games.filter((g) => {
		if (state.selectedOnly) {
			return state.selectedKeys.has(gameKey(g)) && matchesQuery(g, normQuery);
		}
		if ((g.plataforma || "Nintendo Switch") !== state.activeConsole) return false;
		return matchesQuery(g, normQuery);
	});
}

function renderGames() {
	const filtered = getFilteredGames();
	const normQuery = normalizeText(state.searchQuery);

	els.clearSearchBtn.hidden = !state.searchQuery;

	if (state.selectedOnly) {
		els.resultsCount.textContent = `${filtered.length} juego(s) seleccionado(s)`;
	} else {
		els.resultsCount.textContent = normQuery
			? `${filtered.length} resultado(s) en ${formatConsoleLabel(state.activeConsole)}`
			: `${filtered.length} juegos disponibles en ${formatConsoleLabel(state.activeConsole)}`;
	}

	if (!filtered.length) {
		els.grid.innerHTML = "";
		els.emptyState.hidden = false;
		const term = state.searchQuery.trim();
		const msg = term
			? `Hola Supertec! Busqué "${term}" (${state.activeConsole}) en el catálogo de videojuegos y quería consultar si lo tienen disponible.`
			: `Hola Supertec! Quería consultar por juegos de ${state.activeConsole}.`;
		els.emptyQueryText.textContent = term
			? `No encontramos "${term}" en ${state.activeConsole}. Podés consultarnos igual por WhatsApp.`
			: `No hay títulos visibles con este filtro.`;
		els.emptyWaLink.href = `https://wa.me/${state.config.whatsapp}?text=${encodeURIComponent(msg)}`;
		return;
	}

	els.emptyState.hidden = true;
	els.grid.innerHTML = filtered
		.map((g) => {
			const key = gameKey(g);
			const isSelected = state.selectedKeys.has(key);
			const price = resolveGamePrice(g);
			const formato = resolveGameFormat(g);
			const isPaid = normalizeText(formato) === "de pago";
			const metaParts = [];
			if (state.selectedOnly) {
				metaParts.push(`<span class="game-badge">${escHtml(formatConsoleLabel(g.plataforma))}</span>`);
			}
			if (formato) {
				metaParts.push(
					`<span class="game-badge ${isPaid ? "game-badge-paid" : ""}">${escHtml(formato)}</span>`
				);
			}
			if (price > 0) {
				metaParts.push(`<span class="game-price">$${price.toLocaleString("es-AR")}</span>`);
			}

			const imgUrl = resolveGameImg(g);

			return `
				<button
					type="button"
					class="game-card ${isSelected ? "selected" : ""}"
					aria-pressed="${isSelected}"
					data-key="${escHtml(key)}"
				>
					${
						imgUrl
							? `<img class="game-card-thumb" src="${escHtml(imgUrl)}" alt="" loading="lazy" decoding="async" onerror="this.remove()" />`
							: ""
					}
					<div class="game-card-info">
						<div class="game-title">${escHtml(g.titulo)}</div>
						${metaParts.length ? `<div class="game-meta">${metaParts.join("")}</div>` : ""}
					</div>
					<span class="game-check" aria-hidden="true">
						<i class="fa-solid fa-check"></i>
					</span>
				</button>`;
		})
		.join("");
}

function getSelectedGames() {
	return state.games.filter((g) => state.selectedKeys.has(gameKey(g)));
}

function updateOrderUI() {
	const selected = getSelectedGames();
	const count = selected.length;

	els.chipSelectedCount.textContent = String(count);
	els.toggleSelectedBtn.hidden = count === 0;
	if (count === 0 && state.selectedOnly) {
		state.selectedOnly = false;
		els.toggleSelectedBtn.setAttribute("aria-pressed", "false");
	}

	els.orderBar.hidden = count === 0;
	els.barCount.textContent = String(count);
	els.barTitle.textContent =
		count === 1 ? "1 juego seleccionado" : `${count} juegos seleccionados`;

	const subtotal = selected.reduce((sum, g) => sum + resolveGamePrice(g), 0);
	els.barSubtitle.textContent =
		subtotal > 0
			? `Estimado: $${subtotal.toLocaleString("es-AR")} · Enviar a Supertec`
			: "Listo para enviar por WhatsApp";

	if (els.dialog.open) {
		renderSelectedDialogList(selected);
	}
}

function renderSelectedDialogList(selected = getSelectedGames()) {
	if (!selected.length) {
		els.dialog.close();
		return;
	}
	els.selectedList.innerHTML = selected
		.map((g) => {
			const key = gameKey(g);
			const price = resolveGamePrice(g);
			const formato = resolveGameFormat(g);
			const sub = [formatConsoleLabel(g.plataforma), formato, price > 0 ? `$${price.toLocaleString("es-AR")}` : ""]
				.filter(Boolean)
				.join(" · ");
			return `
				<li class="selected-item">
					<div class="selected-item-info">
						<strong>${escHtml(g.titulo)}</strong>
						<span>${escHtml(sub)}</span>
					</div>
					<button
						type="button"
						class="remove-item-btn"
						data-remove-key="${escHtml(key)}"
						aria-label="Quitar ${escHtml(g.titulo)}"
					>
						<i class="fa-solid fa-xmark" aria-hidden="true"></i>
					</button>
				</li>`;
		})
		.join("");
}

function buildWhatsAppUrl() {
	const selected = getSelectedGames();
	if (!selected.length) return null;

	// Agrupar por consola para mantener el mensaje ordenado aunque seleccione de más de una
	const byConsole = new Map();
	for (const g of selected) {
		const plat = g.plataforma || "Nintendo Switch";
		if (!byConsole.has(plat)) byConsole.set(plat, []);
		byConsole.get(plat).push(g);
	}

	const lines = [state.config.mensaje_prefijo || DEFAULT_CATALOG_INFO.mensaje_prefijo];
	let idx = 1;
	let subtotal = 0;

	for (const [plat, games] of byConsole.entries()) {
		lines.push("", `*${formatConsoleLabel(plat)}:*`);
		for (const g of games) {
			const price = resolveGamePrice(g);
			const formato = resolveGameFormat(g);
			subtotal += price;
			const extra = [formato, price > 0 ? `$${price.toLocaleString("es-AR")}` : ""]
				.filter(Boolean)
				.join(" - ");
			lines.push(`${idx}. ${g.titulo}${extra ? ` (${extra})` : ""}`);
			idx++;
		}
	}

	lines.push("", `Total de juegos: ${selected.length}`);
	if (subtotal > 0) {
		lines.push(`Subtotal estimado: $${subtotal.toLocaleString("es-AR")}`);
	}

	const note = els.orderNote.value.trim();
	if (note) {
		lines.push(`Nota: ${note}`);
	}

	return `https://wa.me/${state.config.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`;
}

function sendOrderToWhatsApp() {
	const url = buildWhatsAppUrl();
	if (!url) return;
	window.open(url, "_blank", "noopener");
}

function toggleGameSelection(key) {
	if (state.selectedKeys.has(key)) {
		state.selectedKeys.delete(key);
	} else {
		state.selectedKeys.add(key);
	}
	saveSelection();
	renderGames();
	updateOrderUI();
}

function setupDialogLightDismissFallback() {
	if ("closedBy" in HTMLDialogElement.prototype) return;
	const outside = (e, dialog) => {
		const r = dialog.getBoundingClientRect();
		return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
	};
	let pressedOutside = false;
	els.dialog.addEventListener("pointerdown", (e) => {
		pressedOutside = outside(e, els.dialog);
	});
	els.dialog.addEventListener("pointerup", (e) => {
		if (pressedOutside && outside(e, els.dialog)) els.dialog.close();
	});
}

function bindEvents() {
	els.consoleTabs.addEventListener("click", (e) => {
		const btn = e.target.closest(".console-tab");
		if (!btn) return;
		state.activeConsole = btn.dataset.console;
		state.selectedOnly = false;
		els.toggleSelectedBtn.setAttribute("aria-pressed", "false");
		renderConsoleTabs();
		renderGames();
	});

	els.searchInput.addEventListener("input", () => {
		state.searchQuery = els.searchInput.value;
		renderGames();
	});

	els.clearSearchBtn.addEventListener("click", () => {
		state.searchQuery = "";
		els.searchInput.value = "";
		els.searchInput.focus();
		renderGames();
	});

	els.toggleSelectedBtn.addEventListener("click", () => {
		state.selectedOnly = !state.selectedOnly;
		els.toggleSelectedBtn.setAttribute("aria-pressed", String(state.selectedOnly));
		renderGames();
	});

	els.grid.addEventListener("click", (e) => {
		const card = e.target.closest(".game-card");
		if (!card) return;
		toggleGameSelection(card.dataset.key);
	});

	els.openReviewBtn.addEventListener("click", () => {
		renderSelectedDialogList();
		els.dialog.showModal();
	});

	els.closeDialogBtn.addEventListener("click", () => els.dialog.close());

	els.selectedList.addEventListener("click", (e) => {
		const btn = e.target.closest(".remove-item-btn");
		if (!btn) return;
		toggleGameSelection(btn.dataset.removeKey);
	});

	els.clearSelectionBtn.addEventListener("click", () => {
		state.selectedKeys.clear();
		saveSelection();
		els.dialog.close();
		renderGames();
		updateOrderUI();
	});

	els.sendWaDirectBtn.addEventListener("click", sendOrderToWhatsApp);
	els.confirmWaBtn.addEventListener("click", sendOrderToWhatsApp);

	setupDialogLightDismissFallback();
}

async function loadCatalog() {
	loadSavedSelection();
	const [cfgResult, rowsResult] = await Promise.allSettled([
		loadCatalogConfig(),
		spiderSelect(
			"SELECT id, titulo, plataforma, formato, precio, img, disponible FROM videojuegos_catalogo WHERE disponible = 1 ORDER BY plataforma ASC, titulo ASC"
		),
	]);

	if (cfgResult.status === "fulfilled" && cfgResult.value) {
		state.config = cfgResult.value;
	}
	applyCatalogConfig();

	const rows =
		rowsResult.status === "fulfilled" && Array.isArray(rowsResult.value) ? rowsResult.value : [];
	if (rowsResult.status === "rejected") {
		console.warn("Usando catálogo inicial local:", rowsResult.reason);
	}

	const mergedRows = rows.length ? dedupeCatalogRows(rows) : [];
	const mergedKeys = new Set(mergedRows.map(gameKey));
	const missingSwitch = INITIAL_SWITCH_GAMES.filter((g) => !mergedKeys.has(gameKey(g)));
	state.games = (mergedRows.length ? [...mergedRows, ...missingSwitch] : INITIAL_SWITCH_GAMES)
		.map((g) => ({
			...g,
			titulo: resolveCanonicalTitle(g.plataforma || "Nintendo Switch", g.titulo),
		}))
		.sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));

	// Limpiar de localStorage claves que ya no existen en el catálogo disponible
	const validKeys = new Set(state.games.map(gameKey));
	let pruned = false;
	for (const k of state.selectedKeys) {
		if (!validKeys.has(k)) {
			state.selectedKeys.delete(k);
			pruned = true;
		}
	}
	if (pruned) saveSelection();

	state.activeConsole = resolveInitialConsole();
	renderConsoleTabs();
	renderGames();
	updateOrderUI();
}

bindEvents();
loadCatalog();
