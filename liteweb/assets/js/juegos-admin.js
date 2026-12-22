import {
	CONSOLE_SUGGESTIONS,
	DEFAULT_CATALOG_INFO,
	catalogDedupeKey,
	ensureCatalogConfigTableAndSeed,
	ensureCatalogTableAndSeed,
	escHtml,
	loadCatalogConfig,
	normalizeText,
	resolveCanonicalTitle,
	resolveGameImg,
	saveCatalogConfig,
	spiderQuery,
	spiderSelect,
	sqlEsc,
	uploadCatalogImage,
} from "./juegos-shared.js?v=1.1.5";

let games = [];
let catalogInfo = { ...DEFAULT_CATALOG_INFO };
let initialized = false;
let editingId = null;
let previewObjectUrl = null;

function getContainer() {
	return document.getElementById("tab-juegos-inner");
}

function getHiddenCatalogUrl(consola = "") {
	const base = new URL("./juegos.html", window.location.href);
	if (consola && consola !== "Todas") {
		base.searchParams.set("consola", consola);
	}
	return base.toString();
}

function renderShell() {
	const container = getContainer();
	if (!container) return;

	container.innerHTML = `
		<div style="display:flex; flex-direction:column; gap:1.25rem;">
			<!-- Sección Información del Catálogo -->
			<div class="sorteo-card">
				<div class="sorteo-card-header">
					<h4><i class="fa-solid fa-sliders"></i> Información del Catálogo de Juegos</h4>
					<button type="button" id="j-copy-link" class="s-btn s-btn-blue s-btn-sm">
						<i class="fa-solid fa-link"></i> Copiar link oculto
					</button>
				</div>
				<form id="j-config-form" style="padding: 1rem 1.25rem; display: flex; flex-direction: column; gap: 0.9rem;">
					<p style="margin:0; font-size:0.86rem; color:#555;">
						URL oculta actual: <code id="j-hidden-url" style="background:#f4f6f8; padding:0.2rem 0.45rem; border-radius:4px; word-break:break-all; display:inline-block; max-width:100%;">${escHtml(getHiddenCatalogUrl("Nintendo Switch"))}</code>
					</p>
					<div class="sorteo-grid" style="padding:0;">
						<div class="s-form-group">
							<label for="j-cfg-titulo">Título principal</label>
							<input id="j-cfg-titulo" class="s-input" type="text" required />
						</div>
						<div class="s-form-group">
							<label for="j-cfg-etiqueta">Etiqueta superior (header)</label>
							<input id="j-cfg-etiqueta" class="s-input" type="text" required />
						</div>
						<div class="s-form-group">
							<label for="j-cfg-switch">Nombre pestaña Nintendo Switch</label>
							<input id="j-cfg-switch" class="s-input" type="text" required />
						</div>
						<div class="s-form-group">
							<label for="j-cfg-whatsapp">WhatsApp del local (código país + número, sin +)</label>
							<input id="j-cfg-whatsapp" class="s-input" type="text" required placeholder="5492615031101" />
						</div>
						<div class="s-form-group s-full">
							<label for="j-cfg-subtitulo">Subtítulo / descripción</label>
							<input id="j-cfg-subtitulo" class="s-input" type="text" required />
						</div>
						<div class="s-form-group">
							<label for="j-cfg-prefijo">Encabezado del mensaje de WhatsApp</label>
							<input id="j-cfg-prefijo" class="s-input" type="text" required />
						</div>
						<div class="s-form-group">
							<label for="j-cfg-nota">Texto guía del campo Nota (modal de pedido)</label>
							<input id="j-cfg-nota" class="s-input" type="text" />
						</div>
					</div>
					<div style="display:flex; justify-content:flex-end; align-items:center; gap:0.75rem;">
						<button type="submit" id="j-cfg-save" class="s-btn s-btn-blue">
							<i class="fa-solid fa-floppy-disk"></i> Guardar Información del Catálogo
						</button>
					</div>
					<div id="j-cfg-feedback" style="display:none; padding:0.6rem 0.9rem; border-radius:6px; font-size:0.88rem; font-weight:600;"></div>
				</form>
			</div>

			<!-- Sección Juegos del Catálogo -->
			<div class="sorteo-card">
				<div class="sorteo-card-header">
					<h4><i class="fa-solid fa-gamepad"></i> Juegos del Catálogo</h4>
				</div>
				<div style="padding: 1rem 1.25rem; display: flex; flex-direction: column; gap: 1rem;">
					<!-- Formulario Alta / Edición -->
					<form id="j-form" class="sorteo-grid" style="background:#f8f9fb; border:1px solid #e5e7eb; border-radius:8px; padding:1rem;">
						<div class="s-form-group">
							<label for="j-titulo">Título *</label>
							<input id="j-titulo" class="s-input" type="text" required placeholder="Ej: Mario Kart 8 Deluxe" />
						</div>
						<div class="s-form-group">
							<label for="j-plataforma">Consola / Plataforma *</label>
							<input id="j-plataforma" class="s-input" type="text" list="j-consoles-list" value="Nintendo Switch" required />
							<datalist id="j-consoles-list">
								${CONSOLE_SUGGESTIONS.map((c) => `<option value="${escHtml(c)}"></option>`).join("")}
							</datalist>
						</div>
						<div class="s-form-group">
							<label for="j-formato">Formato / Etiqueta (Opcional)</label>
							<input id="j-formato" class="s-input" type="text" placeholder="Ej: De pago, Digital, Físico" />
						</div>
						<div class="s-form-group">
							<label for="j-precio">Precio ARS (Opcional, 0 = Consultar)</label>
							<input id="j-precio" class="s-input" type="number" min="0" step="1" value="0" />
						</div>
						<div class="s-form-group s-full">
							<label for="j-img">Portada: pegar URL o subir imagen desde tu PC</label>
							<div style="display:flex; gap:0.85rem; align-items:center; flex-wrap:wrap;">
								<div id="j-img-preview-wrap" style="width:58px; height:58px; border-radius:8px; border:1px solid #d0d5dd; background:#eef1f5; display:grid; place-items:center; overflow:hidden; flex-shrink:0;">
									<img id="j-img-preview" alt="Vista previa portada" style="width:100%; height:100%; object-fit:cover; display:none;" />
									<i id="j-img-placeholder" class="fa-solid fa-image" style="color:#9ca3af; font-size:1.25rem;"></i>
								</div>
								<div style="flex:1; min-width:220px; display:flex; flex-direction:column; gap:0.45rem;">
									<input id="j-img" class="s-input" type="text" placeholder="https://... o ./assets/img/juegos/switch/..." />
									<div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
										<input id="j-img-file" type="file" accept=".png,.jpg,.jpeg,.webp,.avif" style="font-size:0.85rem;" />
										<button type="button" id="j-img-clear" class="s-btn s-btn-sm" style="background:#e5e7eb; color:#333;">Limpiar imagen</button>
									</div>
								</div>
							</div>
						</div>
						<div class="s-form-group s-full" style="flex-direction:row; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.75rem;">
							<label style="display:flex; align-items:center; gap:0.5rem; cursor:pointer; font-size:0.9rem;">
								<input id="j-disponible" type="checkbox" checked /> Visible en el catálogo
							</label>
							<div style="display:flex; gap:0.5rem;">
								<button type="button" id="j-cancel-edit" class="s-btn s-btn-sm" style="background:#888; color:#fff; display:none;">Cancelar</button>
								<button type="submit" id="j-save-btn" class="s-btn s-btn-green">
									<i class="fa-solid fa-plus"></i> <span id="j-save-label">Agregar Juego</span>
								</button>
							</div>
						</div>
					</form>

					<!-- Carga masiva -->
					<details style="border:1px solid #e5e7eb; border-radius:8px; padding:0.75rem 1rem; background:#fff;">
						<summary style="cursor:pointer; font-weight:700; font-size:0.92rem;">
							<i class="fa-solid fa-file-import"></i> Carga masiva (pegar lista de juegos)
						</summary>
						<div style="margin-top:0.85rem; display:flex; flex-direction:column; gap:0.65rem;">
							<p style="margin:0; font-size:0.83rem; color:#666;">
								Un juego por línea. Podés pegar solo el título, o usar <code>Título | Formato | Precio</code>.
							</p>
							<div style="display:flex; gap:0.5rem; flex-wrap:wrap; align-items:center;">
								<label for="j-bulk-console" style="font-size:0.85rem; font-weight:600;">Consola:</label>
								<input id="j-bulk-console" class="s-input s-input-sm" style="max-width:220px;" list="j-consoles-list" value="Nintendo Switch" />
							</div>
							<textarea id="j-bulk-text" class="s-input" rows="5" placeholder="God of War&#10;Spider-Man 2 | De pago | 8000&#10;The Last of Us"></textarea>
							<div>
								<button type="button" id="j-bulk-import" class="s-btn s-btn-blue s-btn-sm">
									<i class="fa-solid fa-upload"></i> Importar lista
								</button>
							</div>
						</div>
					</details>

					<div id="j-feedback" style="display:none; padding:0.6rem 0.9rem; border-radius:6px; font-size:0.88rem; font-weight:600;"></div>

					<!-- Filtros de tabla -->
					<div style="display:flex; gap:0.65rem; flex-wrap:wrap; align-items:center;">
						<input id="j-filter-search" class="s-input s-input-sm" style="flex:1; min-width:200px;" type="search" placeholder="Filtrar juegos cargados..." />
						<select id="j-filter-console" class="s-input s-input-sm" style="max-width:220px;">
							<option value="Todas">Todas las consolas</option>
						</select>
						<span id="j-total-badge" class="s-badge">0</span>
					</div>

					<div style="overflow-x:auto;">
						<table class="s-table">
							<thead>
								<tr>
									<th>Portada</th>
									<th>Título</th>
									<th>Consola</th>
									<th>Formato</th>
									<th>Precio</th>
									<th>Estado</th>
									<th>Acciones</th>
								</tr>
							</thead>
							<tbody id="j-table-body"></tbody>
						</table>
					</div>
				</div>
			</div>
		</div>
	`;

	bindEvents();
}

function showMsg(elId, text, isError = false) {
	const el = document.getElementById(elId);
	if (!el) return;
	el.style.display = "block";
	el.style.background = isError ? "#fee2e2" : "#dcfce7";
	el.style.color = isError ? "#991b1b" : "#166534";
	el.textContent = text;
	setTimeout(() => {
		el.style.display = "none";
	}, 4000);
}

function showFeedback(text, isError = false) {
	showMsg("j-feedback", text, isError);
}

function updateImagePreview(src) {
	const imgEl = document.getElementById("j-img-preview");
	const placeholderEl = document.getElementById("j-img-placeholder");
	if (!imgEl || !placeholderEl) return;

	const clean = String(src || "").trim();
	if (!clean) {
		imgEl.style.display = "none";
		imgEl.removeAttribute("src");
		placeholderEl.style.display = "block";
		return;
	}

	imgEl.onload = () => {
		imgEl.style.display = "block";
		placeholderEl.style.display = "none";
	};
	imgEl.onerror = () => {
		imgEl.style.display = "none";
		placeholderEl.style.display = "block";
	};
	imgEl.src = clean;
}

function clearFileSelection() {
	if (previewObjectUrl) {
		URL.revokeObjectURL(previewObjectUrl);
		previewObjectUrl = null;
	}
	const fileInput = document.getElementById("j-img-file");
	if (fileInput) fileInput.value = "";
}

function populateConfigForm() {
	document.getElementById("j-cfg-titulo").value = catalogInfo.titulo;
	document.getElementById("j-cfg-etiqueta").value = catalogInfo.etiqueta_header;
	document.getElementById("j-cfg-switch").value = catalogInfo.switch_etiqueta;
	document.getElementById("j-cfg-whatsapp").value = catalogInfo.whatsapp;
	document.getElementById("j-cfg-subtitulo").value = catalogInfo.subtitulo;
	document.getElementById("j-cfg-prefijo").value = catalogInfo.mensaje_prefijo;
	document.getElementById("j-cfg-nota").value = catalogInfo.nota_placeholder;
}

function refreshConsoleFilter() {
	const select = document.getElementById("j-filter-console");
	if (!select) return;
	const current = select.value || "Todas";
	const consoles = [...new Set(games.map((g) => g.plataforma).filter(Boolean))].sort((a, b) =>
		a === "Nintendo Switch" ? -1 : b === "Nintendo Switch" ? 1 : a.localeCompare(b, "es")
	);
	select.innerHTML = [
		`<option value="Todas">Todas las consolas (${games.length})</option>`,
		...consoles.map((c) => {
			const count = games.filter((g) => g.plataforma === c).length;
			return `<option value="${escHtml(c)}">${escHtml(c)} (${count})</option>`;
		}),
	].join("");
	if ([...select.options].some((o) => o.value === current)) {
		select.value = current;
	}
	updateHiddenUrlDisplay();
}

function updateHiddenUrlDisplay() {
	const select = document.getElementById("j-filter-console");
	const code = document.getElementById("j-hidden-url");
	if (!code) return;
	const chosen = select && select.value !== "Todas" ? select.value : "Nintendo Switch";
	code.textContent = getHiddenCatalogUrl(chosen);
}

function renderTable() {
	const tbody = document.getElementById("j-table-body");
	const badge = document.getElementById("j-total-badge");
	if (!tbody) return;

	const q = normalizeText(document.getElementById("j-filter-search")?.value || "");
	const plat = document.getElementById("j-filter-console")?.value || "Todas";

	const filtered = games.filter((g) => {
		if (plat !== "Todas" && g.plataforma !== plat) return false;
		if (!q) return true;
		return normalizeText(`${g.titulo} ${g.plataforma} ${g.formato || ""}`).includes(q);
	});

	if (badge) badge.textContent = String(filtered.length);

	if (!filtered.length) {
		tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:#666; padding:1.5rem;">No hay juegos que coincidan.</td></tr>`;
		return;
	}

	tbody.innerHTML = filtered
		.map((g) => {
			const active = Number(g.disponible) === 1;
			const price = Number(g.precio) || 0;
			const imgUrl = resolveGameImg(g);
			return `
				<tr>
					<td data-label="Portada">
						${
							imgUrl
								? `<img src="${escHtml(imgUrl)}" alt="" style="width:44px; height:44px; object-fit:cover; border-radius:6px; border:1px solid #e5e7eb;" />`
								: `<span style="color:#9ca3af; font-size:0.8rem;">Sin portada</span>`
						}
					</td>
					<td data-label="Título"><strong>${escHtml(g.titulo)}</strong></td>
					<td data-label="Consola">${escHtml(g.plataforma)}</td>
					<td data-label="Formato">${escHtml(g.formato || "—")}</td>
					<td data-label="Precio">${price > 0 ? `$${price.toLocaleString("es-AR")}` : "Consultar"}</td>
					<td data-label="Estado">
						<button type="button" class="s-btn s-btn-sm ${active ? "s-btn-green" : ""}" data-toggle-id="${g.id}" style="${active ? "" : "background:#9ca3af; color:#fff;"}">
							${active ? "Visible" : "Oculto"}
						</button>
					</td>
					<td data-label="Acciones" class="actions">
						<button type="button" class="edit-btn" data-edit-id="${g.id}">Editar</button>
						<button type="button" class="delete-btn" data-del-id="${g.id}">Eliminar</button>
					</td>
				</tr>`;
		})
		.join("");
}

function resetForm() {
	editingId = null;
	clearFileSelection();
	document.getElementById("j-titulo").value = "";
	document.getElementById("j-formato").value = "";
	document.getElementById("j-precio").value = "0";
	document.getElementById("j-img").value = "";
	document.getElementById("j-disponible").checked = true;
	document.getElementById("j-save-label").textContent = "Agregar Juego";
	document.getElementById("j-cancel-edit").style.display = "none";
	updateImagePreview("");
}

async function refreshAll() {
	await Promise.all([ensureCatalogConfigTableAndSeed(), ensureCatalogTableAndSeed()]);
	const [cfg, rows] = await Promise.all([
		loadCatalogConfig(),
		spiderSelect(
			"SELECT id, titulo, plataforma, formato, precio, img, disponible FROM videojuegos_catalogo ORDER BY plataforma ASC, titulo ASC"
		),
	]);
	catalogInfo = cfg;
	games = rows;
	populateConfigForm();
	refreshConsoleFilter();
	renderTable();
}

function bindEvents() {
	document.getElementById("j-copy-link")?.addEventListener("click", async () => {
		const url = document.getElementById("j-hidden-url")?.textContent || getHiddenCatalogUrl();
		try {
			await navigator.clipboard.writeText(url);
			showMsg("j-cfg-feedback", `Link copiado: ${url}`);
		} catch {
			showMsg("j-cfg-feedback", url);
		}
	});

	document.getElementById("j-config-form")?.addEventListener("submit", async (e) => {
		e.preventDefault();
		const btn = document.getElementById("j-cfg-save");
		btn.disabled = true;
		try {
			const nextInfo = {
				titulo: document.getElementById("j-cfg-titulo").value.trim() || DEFAULT_CATALOG_INFO.titulo,
				etiqueta_header:
					document.getElementById("j-cfg-etiqueta").value.trim() || DEFAULT_CATALOG_INFO.etiqueta_header,
				switch_etiqueta:
					document.getElementById("j-cfg-switch").value.trim() || DEFAULT_CATALOG_INFO.switch_etiqueta,
				whatsapp: document.getElementById("j-cfg-whatsapp").value.trim() || DEFAULT_CATALOG_INFO.whatsapp,
				subtitulo:
					document.getElementById("j-cfg-subtitulo").value.trim() || DEFAULT_CATALOG_INFO.subtitulo,
				mensaje_prefijo:
					document.getElementById("j-cfg-prefijo").value.trim() || DEFAULT_CATALOG_INFO.mensaje_prefijo,
				nota_placeholder: document.getElementById("j-cfg-nota").value.trim(),
			};
			await saveCatalogConfig(nextInfo);
			catalogInfo = await loadCatalogConfig();
			populateConfigForm();
			showMsg("j-cfg-feedback", "Información del catálogo guardada.");
		} catch (err) {
			showMsg("j-cfg-feedback", `Error al guardar información: ${err.message}`, true);
		} finally {
			btn.disabled = false;
		}
	});

	document.getElementById("j-img")?.addEventListener("input", (e) => {
		clearFileSelection();
		updateImagePreview(e.target.value);
	});

	document.getElementById("j-img-file")?.addEventListener("change", (e) => {
		const file = e.target.files?.[0];
		if (previewObjectUrl) {
			URL.revokeObjectURL(previewObjectUrl);
			previewObjectUrl = null;
		}
		if (!file) {
			updateImagePreview(document.getElementById("j-img")?.value || "");
			return;
		}
		previewObjectUrl = URL.createObjectURL(file);
		updateImagePreview(previewObjectUrl);
	});

	document.getElementById("j-img-clear")?.addEventListener("click", () => {
		clearFileSelection();
		const imgInput = document.getElementById("j-img");
		if (imgInput) imgInput.value = "";
		updateImagePreview("");
	});

	document.getElementById("j-filter-search")?.addEventListener("input", renderTable);
	document.getElementById("j-filter-console")?.addEventListener("change", () => {
		updateHiddenUrlDisplay();
		renderTable();
	});

	document.getElementById("j-cancel-edit")?.addEventListener("click", resetForm);

	document.getElementById("j-form")?.addEventListener("submit", async (e) => {
		e.preventDefault();
		const titulo = document.getElementById("j-titulo").value.trim();
		const plataforma = document.getElementById("j-plataforma").value.trim();
		const formato = document.getElementById("j-formato").value.trim();
		const precio = Number(document.getElementById("j-precio").value) || 0;
		let img = document.getElementById("j-img").value.trim();
		const file = document.getElementById("j-img-file").files?.[0];
		const disponible = document.getElementById("j-disponible").checked ? 1 : 0;

		if (!titulo || !plataforma) return;

		const saveBtn = document.getElementById("j-save-btn");
		const saveLabel = document.getElementById("j-save-label");
		const prevLabel = saveLabel.textContent;
		saveBtn.disabled = true;

		try {
			if (file) {
				saveLabel.textContent = "Subiendo portada...";
				img = await uploadCatalogImage(file);
			}

			saveLabel.textContent = "Guardando...";
			const canonicalTitulo = resolveCanonicalTitle(plataforma, titulo) || titulo;
			const key = catalogDedupeKey(plataforma, canonicalTitulo);
			const existing =
				editingId === null
					? games.find((g) => catalogDedupeKey(g.plataforma, g.titulo) === key)
					: null;
			const targetId = editingId !== null ? Number(editingId) : existing ? Number(existing.id) : null;

			if (targetId !== null) {
				const finalImg = img || existing?.img || "";
				const finalFmt = formato || existing?.formato || "";
				await spiderQuery(`
					UPDATE videojuegos_catalogo
					SET titulo='${sqlEsc(canonicalTitulo)}', plataforma='${sqlEsc(plataforma)}', formato='${sqlEsc(finalFmt)}',
					    precio=${precio}, img='${sqlEsc(finalImg)}', disponible=${disponible}
					WHERE id=${targetId}
				`);
				showFeedback(
					existing
						? `"${canonicalTitulo}" ya existía: se priorizó actualizar su precio e información sin duplicar.`
						: `"${canonicalTitulo}" actualizado.`
				);
			} else {
				await spiderQuery(`
					INSERT INTO videojuegos_catalogo (titulo, plataforma, formato, precio, img, disponible)
					VALUES ('${sqlEsc(canonicalTitulo)}', '${sqlEsc(plataforma)}', '${sqlEsc(formato)}', ${precio}, '${sqlEsc(img)}', ${disponible})
				`);
				showFeedback(`"${canonicalTitulo}" agregado a ${plataforma}.`);
			}
			resetForm();
			await refreshAll();
		} catch (err) {
			showFeedback(`Error al guardar: ${err.message}`, true);
			saveLabel.textContent = prevLabel;
		} finally {
			saveBtn.disabled = false;
		}
	});

	document.getElementById("j-bulk-import")?.addEventListener("click", async () => {
		const plataforma = document.getElementById("j-bulk-console").value.trim() || "Nintendo Switch";
		const raw = document.getElementById("j-bulk-text").value;
		const dedupedBatch = new Map();
		for (const line of raw.split(/\r?\n/)) {
			const trimmed = line.trim();
			if (!trimmed) continue;
			const [rawTitulo, formato = "", precioStr = ""] = trimmed.split("|").map((s) => s.trim());
			const titulo = resolveCanonicalTitle(plataforma, rawTitulo);
			if (!titulo) continue;
			const hasExplicitPrice = precioStr !== "";
			const precio = hasExplicitPrice ? Number(precioStr) || 0 : 0;
			const key = catalogDedupeKey(plataforma, titulo);
			const prev = dedupedBatch.get(key);
			// Priorizar precio si hay duplicados en la lista pegada
			if (!prev || (hasExplicitPrice && precio !== prev.precio)) {
				dedupedBatch.set(key, {
					titulo,
					plataforma,
					formato: formato || prev?.formato || "",
					precio: hasExplicitPrice ? precio : prev?.precio || 0,
					hasExplicitPrice: hasExplicitPrice || Boolean(prev?.hasExplicitPrice),
				});
			}
		}

		const rows = [...dedupedBatch.values()];
		if (!rows.length) {
			showFeedback("Pegá al menos un título para importar.", true);
			return;
		}

		try {
			const existingMap = new Map(
				games.map((g) => [catalogDedupeKey(g.plataforma, g.titulo), g])
			);
			const toInsert = [];
			let updatedCount = 0;

			for (const r of rows) {
				const existing = existingMap.get(catalogDedupeKey(r.plataforma, r.titulo));
				if (!existing) {
					toInsert.push(r);
					continue;
				}
				const currentPrice = Number(existing.precio) || 0;
				const nextPrice = r.hasExplicitPrice ? r.precio : currentPrice;
				const nextFmt = r.formato || existing.formato || "";
				if (
					nextPrice !== currentPrice ||
					nextFmt !== (existing.formato || "") ||
					r.titulo !== existing.titulo
				) {
					await spiderQuery(`
						UPDATE videojuegos_catalogo
						SET titulo='${sqlEsc(r.titulo)}', formato='${sqlEsc(nextFmt)}', precio=${nextPrice}
						WHERE id=${Number(existing.id)}
					`);
					updatedCount++;
				}
			}

			if (toInsert.length) {
				const values = toInsert
					.map(
						(r) =>
							`('${sqlEsc(r.titulo)}', '${sqlEsc(r.plataforma)}', '${sqlEsc(r.formato)}', ${r.precio}, '', 1)`
					)
					.join(", ");
				await spiderQuery(
					`INSERT INTO videojuegos_catalogo (titulo, plataforma, formato, precio, img, disponible) VALUES ${values}`
				);
			}
			document.getElementById("j-bulk-text").value = "";
			showFeedback(
				`Listo en ${plataforma}: ${toInsert.length} agregado(s), ${updatedCount} actualizado(s) sin duplicados.`
			);
			await refreshAll();
		} catch (err) {
			showFeedback(`Error en carga masiva: ${err.message}`, true);
		}
	});

	document.getElementById("j-table-body")?.addEventListener("click", async (e) => {
		const toggleBtn = e.target.closest("[data-toggle-id]");
		if (toggleBtn) {
			const id = Number(toggleBtn.dataset.toggleId);
			const game = games.find((g) => Number(g.id) === id);
			if (!game) return;
			const next = Number(game.disponible) === 1 ? 0 : 1;
			try {
				await spiderQuery(`UPDATE videojuegos_catalogo SET disponible=${next} WHERE id=${id}`);
				await refreshAll();
			} catch (err) {
				showFeedback(`Error al cambiar estado: ${err.message}`, true);
			}
			return;
		}

		const editBtn = e.target.closest("[data-edit-id]");
		if (editBtn) {
			const id = Number(editBtn.dataset.editId);
			const game = games.find((g) => Number(g.id) === id);
			if (!game) return;
			editingId = id;
			clearFileSelection();
			const effectiveImg = resolveGameImg(game);
			document.getElementById("j-titulo").value = game.titulo || "";
			document.getElementById("j-plataforma").value = game.plataforma || "Nintendo Switch";
			document.getElementById("j-formato").value = game.formato || "";
			document.getElementById("j-precio").value = Number(game.precio) || 0;
			document.getElementById("j-img").value = effectiveImg;
			document.getElementById("j-disponible").checked = Number(game.disponible) === 1;
			document.getElementById("j-save-label").textContent = "Guardar Cambios";
			document.getElementById("j-cancel-edit").style.display = "inline-flex";
			updateImagePreview(effectiveImg);
			document.getElementById("j-titulo").focus();
			document.getElementById("j-form").scrollIntoView({ behavior: "smooth", block: "nearest" });
			return;
		}

		const delBtn = e.target.closest("[data-del-id]");
		if (delBtn) {
			const id = Number(delBtn.dataset.delId);
			const game = games.find((g) => Number(g.id) === id);
			if (!game || !confirm(`¿Eliminar "${game.titulo}" (${game.plataforma})?`)) return;
			try {
				await spiderQuery(`DELETE FROM videojuegos_catalogo WHERE id=${id}`);
				if (editingId === id) resetForm();
				showFeedback(`"${game.titulo}" eliminado.`);
				await refreshAll();
			} catch (err) {
				showFeedback(`Error al eliminar: ${err.message}`, true);
			}
		}
	});
}

export async function initJuegosTab() {
	if (!initialized) {
		renderShell();
		initialized = true;
	}
	try {
		await refreshAll();
	} catch (err) {
		showFeedback(`Error cargando catálogo: ${err.message}`, true);
	}
}
