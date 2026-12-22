import { API_URL } from "./api.js";

export const WHATSAPP_NUMBER = "5492615031101";
export const SPIDER_PROXY_API = `${API_URL}/api/spider-proxy`;
export const SPIDER_DB_SUPERTEC = "sw_Franco Calegari_supertec";

export const DEFAULT_CATALOG_INFO = {
	titulo: "Buscador de Videojuegos",
	subtitulo:
		"Juegos para Magia de Switch · Buscá tus títulos, seleccionalos y armá tu pedido por WhatsApp.",
	etiqueta_header: "Catálogo de Juegos",
	switch_etiqueta: "Nintendo Switch · Magia",
	whatsapp: WHATSAPP_NUMBER,
	mensaje_prefijo: "Hola Supertec! Quiero hacer este pedido desde el catálogo de videojuegos:",
	nota_placeholder: "Ej: Nintendo Switch OLED, para instalar...",
};

export const CONSOLE_SUGGESTIONS = [
	"Nintendo Switch",
	"PS5",
	"PS4",
	"PS3",
	"PS2",
	"Xbox Series",
	"Xbox 360",
	"PC",
];

const INITIAL_SWITCH_ENTRIES = [
	["Batman", "batman.jpg", "De pago"],
	["Bob Esponja", "bob-esponja.jpg", ""],
	["Crash Bandicoot 4: It's About Time", "crash-bandicoot-4.jpg", ""],
	["Cuphead", "cuphead.jpg", ""],
	["Detective Pikachu", "detective-pikachu.jpg", ""],
	["Donkey Kong Country", "donkey-kong-country.jpg", ""],
	["F1", "f1.jpg", ""],
	["FC 26", "fc-26.jpg", "De pago"],
	["FC 27", "fc-27.jpg", "De pago"],
	["It Takes Two", "it-takes-two.jpg", ""],
	["Kirby", "kirby.jpg", ""],
	["Luigi's Mansion 2", "luigis-mansion-2.jpg", "De pago"],
	["Luigi's Mansion 3", "luigis-mansion-3.jpg", "De pago"],
	["Mario + Rabbids", "mario-rabbids.jpg", ""],
	["Mario + Rabbids Sparks of Hope", "mario-rabbids-sparks-of-hope.jpg", "De pago"],
	["Mario Kart 8 Deluxe", "mario-kart-8-deluxe.jpg", "De pago"],
	["Mario Tennis Aces", "mario-tennis-aces.jpg", ""],
	["Mario World", "mario-world.jpg", ""],
	["Marvel Super Heroes", "marvel-super-heroes.jpg", ""],
	["Metroid Dread", "metroid-dread.jpg", ""],
	["Metroid Prime Remastered", "metroid-prime-remastered.jpg", ""],
	["Minecraft", "minecraft.jpg", ""],
	["New Super Mario Bros. U Deluxe", "new-super-mario-bros-u-deluxe.jpg", ""],
	["Nintendo Switch Sports", "nintendo-switch-sports.jpg", ""],
	["Paper Mario", "paper-mario.jpg", ""],
	["Plants vs. Zombies: Battle for Neighborville", "plants-vs-zombies-bfn.jpg", ""],
	["Pokémon Espada", "pokemon-espada.jpg", "De pago"],
	["Pokémon Legends", "pokemon-legends.jpg", ""],
	["Poppy Playtime", "poppy-playtime.jpg", ""],
	["Prince of Persia", "prince-of-persia.jpg", ""],
	["Red Dead Redemption", "red-dead-redemption.jpg", ""],
	["Resident Evil 6", "resident-evil-6.jpg", "De pago"],
	["Splatoon 2", "splatoon-2.jpg", ""],
	["Splatoon 3", "splatoon-3.jpg", ""],
	["Super Mario Bros. Wonder", "super-mario-bros-wonder.jpg", ""],
	["Super Mario Galaxy 1", "super-mario-galaxy-1.jpg", ""],
	["Super Mario Galaxy 2", "super-mario-galaxy-2.jpg", ""],
	["Super Mario Odyssey", "super-mario-odyssey.jpg", "De pago"],
	["Super Mario Party Jamboree", "super-mario-party-jamboree.jpg", ""],
	["Super Smash Bros. Ultimate", "super-smash-bros-ultimate.jpg", "De pago"],
	["Tortugas Ninja", "tortugas-ninja.jpg", ""],
	["Wolfenstein 2", "wolfenstein-2.jpg", "De pago"],
	["Zelda", "zelda.jpg", "De pago"],
	["Zelda 1", "zelda-1.jpg", "De pago"],
].map(([titulo, file, formato]) => [titulo, `./assets/img/juegos/switch/${file}`, formato]);

export const DEFAULT_PAID_GAME_PRICE = 8000;
const CATALOG_SYNC_VERSION = "v1.1.5";

const SWITCH_TITLE_ALIASES = {
	fc26: "FC 26",
	fc27: "FC 27",
	"luigi mansinon 2": "Luigi's Mansion 2",
	"luigi mansion 2": "Luigi's Mansion 2",
	"luigi mansion 3": "Luigi's Mansion 3",
	"mario kart 8": "Mario Kart 8 Deluxe",
	"mario odyssey": "Super Mario Odyssey",
	"mario rabit spark of hope": "Mario + Rabbids Sparks of Hope",
	"wolfttein 2": "Wolfenstein 2",
	"mario + rabidds": "Mario + Rabbids",
	"mario bros u deluxe": "New Super Mario Bros. U Deluxe",
	"mario paper": "Paper Mario",
	"mario party jamboree": "Super Mario Party Jamboree",
	"metroid prime remaster": "Metroid Prime Remastered",
	"metroid read": "Metroid Dread",
	"poquemon legend": "Pokémon Legends",
	"spkatoon 3": "Splatoon 3",
	"crash bandicoot 4 its about time": "Crash Bandicoot 4: It's About Time",
	"plants vs zombies battle for neighborville": "Plants vs. Zombies: Battle for Neighborville",
	reddead: "Red Dead Redemption",
	tennis: "Mario Tennis Aces",
	"tortugas ninnja": "Tortugas Ninja",
};

export const INITIAL_SWITCH_GAMES = INITIAL_SWITCH_ENTRIES.map(([titulo, img, formato], i) => ({
	id: -(i + 1),
	titulo,
	plataforma: "Nintendo Switch",
	formato,
	precio: formato === "De pago" ? DEFAULT_PAID_GAME_PRICE : 0,
	img,
	disponible: 1,
}));

export function escHtml(str) {
	return String(str ?? "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

export function sqlEsc(val) {
	return String(val ?? "").replace(/\\/g, "\\\\").replace(/'/g, "''");
}

export function normalizeText(str) {
	return String(str ?? "")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/\s+/g, " ")
		.trim();
}

export function cleanFolderTitle(str) {
	return String(str ?? "").replace(/\[[^\]]*\]/g, "").replace(/\s+/g, " ").trim();
}

export function resolveCanonicalTitle(plataforma, rawTitle) {
	const cleaned = cleanFolderTitle(rawTitle);
	if (normalizeText(plataforma) === "nintendo switch") {
		const norm = normalizeText(cleaned);
		if (SWITCH_TITLE_ALIASES[norm]) return SWITCH_TITLE_ALIASES[norm];
	}
	return cleaned;
}

export function catalogDedupeKey(plataforma, titulo) {
	const canonical = resolveCanonicalTitle(plataforma, titulo);
	return `${normalizeText(plataforma)}::${normalizeText(canonical)}`;
}

const DEFAULT_SWITCH_BY_KEY = new Map(
	INITIAL_SWITCH_GAMES.map((g) => [normalizeText(g.titulo), g])
);

const DEFAULT_SWITCH_COVERS = new Map(
	INITIAL_SWITCH_ENTRIES.map(([titulo, img]) => [normalizeText(titulo), img])
);

const DEFAULT_SWITCH_PAID = new Set(
	INITIAL_SWITCH_ENTRIES.filter(([, , formato]) => formato === "De pago").map(([titulo]) =>
		normalizeText(titulo)
	)
);

export function resolveGameImg(game) {
	if (game?.img && String(game.img).trim()) return String(game.img).trim();
	if (normalizeText(game?.plataforma) === "nintendo switch") {
		const canonical = resolveCanonicalTitle(game?.plataforma, game?.titulo);
		return DEFAULT_SWITCH_COVERS.get(normalizeText(canonical)) || "";
	}
	return "";
}

export function resolveGameFormat(game) {
	if (game?.formato && String(game.formato).trim()) return String(game.formato).trim();
	if (normalizeText(game?.plataforma) === "nintendo switch") {
		const canonical = resolveCanonicalTitle(game?.plataforma, game?.titulo);
		if (DEFAULT_SWITCH_PAID.has(normalizeText(canonical))) return "De pago";
	}
	return "";
}

export function resolveGamePrice(game) {
	const price = Number(game?.precio) || 0;
	if (price > 0) return price;
	if (normalizeText(game?.plataforma) === "nintendo switch") {
		const canonical = resolveCanonicalTitle(game?.plataforma, game?.titulo);
		if (DEFAULT_SWITCH_PAID.has(normalizeText(canonical))) return DEFAULT_PAID_GAME_PRICE;
	}
	return 0;
}

export function dedupeCatalogRows(rows) {
	const map = new Map();
	for (const row of rows) {
		const key = catalogDedupeKey(row.plataforma || "Nintendo Switch", row.titulo);
		const prev = map.get(key);
		if (!prev) {
			map.set(key, row);
			continue;
		}
		// Priorizar el registro con precio válido (y si ambos tienen, el que coincide con el precio esperado o el mayor/más reciente)
		const expected = DEFAULT_SWITCH_BY_KEY.get(normalizeText(resolveCanonicalTitle(row.plataforma, row.titulo)));
		const prevPrice = Number(prev.precio) || 0;
		const currPrice = Number(row.precio) || 0;
		if (expected) {
			if (currPrice === expected.precio && prevPrice !== expected.precio) {
				map.set(key, row);
			}
		} else if (currPrice > 0 && prevPrice <= 0) {
			map.set(key, row);
		} else if (currPrice > 0 && prevPrice > 0 && Number(row.id) > Number(prev.id)) {
			map.set(key, row);
		}
	}
	return [...map.values()];
}

export async function spiderQuery(sql) {
	const res = await fetch(`${SPIDER_PROXY_API}/query`, {
		method: "POST",
		headers: { "Content-Type": "application/json", Accept: "application/json" },
		body: JSON.stringify({ database: SPIDER_DB_SUPERTEC, query: sql }),
	});
	const data = await res.json();
	if (!data.success) {
		throw new Error(data.message || data.error || "SpiderDB error");
	}
	return data.result;
}

export async function spiderSelect(sql) {
	const result = await spiderQuery(sql);
	return Array.isArray(result) ? result : [];
}

let catalogReady = false;
export async function ensureCatalogTableAndSeed() {
	if (catalogReady) return;
	await ensureCatalogConfigTableAndSeed();
	await spiderQuery(`
		CREATE TABLE IF NOT EXISTS videojuegos_catalogo (
			id INT PRIMARY KEY AUTO_INCREMENT,
			titulo VARCHAR(180) NOT NULL,
			plataforma VARCHAR(60) NOT NULL,
			formato VARCHAR(60) DEFAULT '',
			precio DECIMAL(10,2) DEFAULT 0,
			img TEXT,
			disponible TINYINT DEFAULT 1,
			created_at DATETIME DEFAULT NOW()
		)
	`);

	const syncRows = await spiderSelect("SELECT switch_etiqueta FROM videojuegos_config WHERE id = 2 LIMIT 1");
	const forcePriceSync = syncRows[0]?.switch_etiqueta !== CATALOG_SYNC_VERSION;

	const existingRows = await spiderSelect(
		"SELECT id, titulo, plataforma, formato, precio, img, disponible FROM videojuegos_catalogo ORDER BY id ASC"
	);

	// 1. Deduplicar filas existentes priorizando precio válido / esperado
	const groups = new Map();
	for (const row of existingRows) {
		const key = catalogDedupeKey(row.plataforma || "Nintendo Switch", row.titulo);
		if (!groups.has(key)) groups.set(key, []);
		groups.get(key).push(row);
	}

	const dupIdsToDelete = [];
	const keptByKey = new Map();
	for (const [key, list] of groups.entries()) {
		const keeper = dedupeCatalogRows(list)[0];
		keptByKey.set(key, keeper);
		for (const item of list) {
			if (Number(item.id) !== Number(keeper.id)) dupIdsToDelete.push(Number(item.id));
		}
	}
	if (dupIdsToDelete.length) {
		await spiderQuery(`DELETE FROM videojuegos_catalogo WHERE id IN (${dupIdsToDelete.join(",")})`);
	}

	// 2. Insertar juegos faltantes y sincronizar precios/portadas/títulos canónicos
	const missingEntries = [];
	for (const entry of INITIAL_SWITCH_GAMES) {
		const key = catalogDedupeKey(entry.plataforma, entry.titulo);
		const row = keptByKey.get(key);
		if (!row) {
			missingEntries.push(entry);
			continue;
		}
		const rowPrice = Number(row.precio) || 0;
		const rowImg = String(row.img || "").trim();
		const rowFmt = String(row.formato || "").trim();
		const sets = [];

		if (row.titulo !== entry.titulo) sets.push(`titulo='${sqlEsc(entry.titulo)}'`);
		if (!rowImg && entry.img) sets.push(`img='${sqlEsc(entry.img)}'`);
		if (entry.formato && !rowFmt) sets.push(`formato='${sqlEsc(entry.formato)}'`);

		// Priorizar actualización de precio si está mal en DB (0 o distinto al esperado durante la sincronización)
		if ((forcePriceSync && rowPrice !== entry.precio) || (entry.precio > 0 && rowPrice <= 0)) {
			sets.push(`precio=${entry.precio}`);
			if (entry.formato && rowFmt !== entry.formato) {
				sets.push(`formato='${sqlEsc(entry.formato)}'`);
			}
		}

		if (sets.length) {
			await spiderQuery(`UPDATE videojuegos_catalogo SET ${sets.join(", ")} WHERE id=${Number(row.id)}`);
		}
	}

	if (missingEntries.length) {
		const valuesSql = missingEntries
			.map(
				(g) =>
					`('${sqlEsc(g.titulo)}', '${sqlEsc(g.plataforma)}', '${sqlEsc(g.formato)}', ${g.precio}, '${sqlEsc(
						g.img
					)}', 1)`
			)
			.join(", ");
		await spiderQuery(
			`INSERT INTO videojuegos_catalogo (titulo, plataforma, formato, precio, img, disponible) VALUES ${valuesSql}`
		);
	}

	if (forcePriceSync) {
		await spiderQuery(`
			INSERT INTO videojuegos_config (id, titulo, switch_etiqueta)
			VALUES (2, '__sync__', '${sqlEsc(CATALOG_SYNC_VERSION)}')
			ON DUPLICATE KEY UPDATE switch_etiqueta='${sqlEsc(CATALOG_SYNC_VERSION)}'
		`);
	}
	catalogReady = true;
}

let configTableReady = false;
export async function ensureCatalogConfigTableAndSeed() {
	if (configTableReady) return;
	await spiderQuery(`
		CREATE TABLE IF NOT EXISTS videojuegos_config (
			id INT PRIMARY KEY,
			titulo VARCHAR(180) NOT NULL,
			subtitulo TEXT,
			etiqueta_header VARCHAR(80) DEFAULT '',
			switch_etiqueta VARCHAR(100) DEFAULT '',
			whatsapp VARCHAR(30) DEFAULT '',
			mensaje_prefijo TEXT,
			nota_placeholder VARCHAR(180) DEFAULT ''
		)
	`);
	const d = DEFAULT_CATALOG_INFO;
	await spiderQuery(`
		INSERT IGNORE INTO videojuegos_config
			(id, titulo, subtitulo, etiqueta_header, switch_etiqueta, whatsapp, mensaje_prefijo, nota_placeholder)
		VALUES
			(1, '${sqlEsc(d.titulo)}', '${sqlEsc(d.subtitulo)}', '${sqlEsc(d.etiqueta_header)}', '${sqlEsc(
		d.switch_etiqueta
	)}', '${sqlEsc(d.whatsapp)}', '${sqlEsc(d.mensaje_prefijo)}', '${sqlEsc(d.nota_placeholder)}')
	`);
	configTableReady = true;
}

export async function loadCatalogConfig() {
	try {
		const rows = await spiderSelect("SELECT * FROM videojuegos_config WHERE id = 1 LIMIT 1");
		if (!rows.length) return { ...DEFAULT_CATALOG_INFO };
		const row = rows[0];
		return {
			titulo: row.titulo || DEFAULT_CATALOG_INFO.titulo,
			subtitulo: row.subtitulo || DEFAULT_CATALOG_INFO.subtitulo,
			etiqueta_header: row.etiqueta_header || DEFAULT_CATALOG_INFO.etiqueta_header,
			switch_etiqueta: row.switch_etiqueta || DEFAULT_CATALOG_INFO.switch_etiqueta,
			whatsapp: String(row.whatsapp || DEFAULT_CATALOG_INFO.whatsapp).replace(/\D/g, "") || WHATSAPP_NUMBER,
			mensaje_prefijo: row.mensaje_prefijo || DEFAULT_CATALOG_INFO.mensaje_prefijo,
			nota_placeholder: row.nota_placeholder || DEFAULT_CATALOG_INFO.nota_placeholder,
		};
	} catch {
		return { ...DEFAULT_CATALOG_INFO };
	}
}

export async function saveCatalogConfig(info) {
	await ensureCatalogConfigTableAndSeed();
	await spiderQuery(`
		UPDATE videojuegos_config SET
			titulo='${sqlEsc(info.titulo)}',
			subtitulo='${sqlEsc(info.subtitulo)}',
			etiqueta_header='${sqlEsc(info.etiqueta_header)}',
			switch_etiqueta='${sqlEsc(info.switch_etiqueta)}',
			whatsapp='${sqlEsc(String(info.whatsapp || "").replace(/\D/g, "") || WHATSAPP_NUMBER)}',
			mensaje_prefijo='${sqlEsc(info.mensaje_prefijo)}',
			nota_placeholder='${sqlEsc(info.nota_placeholder)}'
		WHERE id = 1
	`);
}

export async function uploadCatalogImage(file) {
	const form = new FormData();
	form.append("files", file);
	const res = await fetch(`${SPIDER_PROXY_API}/upload`, {
		method: "POST",
		body: form,
	});
	const data = await res.json();
	const fileId =
		data?.files?.[0]?.id ||
		data?.data?.files?.[0]?.id ||
		(Array.isArray(data) && data[0]?.id) ||
		data?.id;
	if (fileId) return `${SPIDER_PROXY_API}/file/${fileId}`;
	if (data?.url) return data.url;
	throw new Error(data?.message || data?.error || "No se pudo subir la imagen de portada");
}
