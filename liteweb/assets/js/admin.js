import { apiFetch, API_BASE_URL, API_URL } from "./api.js";
import { initSorteoTab } from "./sorteo-admin.js";
import { initJuegosTab } from "./juegos-admin.js?v=1.1.5";

let productos = [];
let ventas = [];
let servicios = [];
let banners = [];
let horarios = [];
let currentType = "productos"; // 'productos', 'ventas', 'servicios', 'banners'

const SPIDER_PROXY_API = `${API_URL}/api/spider-proxy`;
const SPIDER_DB_SUPERTEC = "sw_Franco Calegari_supertec";

async function spiderQueryAdmin(sql) {
	const res = await fetch(`${SPIDER_PROXY_API}/query`, {
		method: "POST",
		headers: { "Content-Type": "application/json", "Accept": "application/json" },
		body: JSON.stringify({ database: SPIDER_DB_SUPERTEC, query: sql }),
	});
	const data = await res.json();
	if (!data.success && !data.result) {
		throw new Error(data.message || data.error || "Spider SQL error");
	}
	return data.result;
}

function escSql(val) {
	if (val === null || val === undefined) return "NULL";
	return `'${String(val).replace(/\\/g, "\\\\").replace(/'/g, "''")}'`;
}

let bannersTableReady = false;
async function ensureBannersTable() {
	if (bannersTableReady) return;
	await spiderQueryAdmin(`
		CREATE TABLE IF NOT EXISTS banners_servicios (
			id INT AUTO_INCREMENT PRIMARY KEY,
			title VARCHAR(150) NOT NULL,
			description TEXT,
			img VARCHAR(500) NOT NULL,
			cta_text VARCHAR(80) DEFAULT 'Consultar por WhatsApp',
			cta_link VARCHAR(500) DEFAULT '',
			orden INT DEFAULT 0,
			active TINYINT DEFAULT 1,
			created_at DATETIME DEFAULT CURRENT_TIMESTAMP
		)
	`);
	bannersTableReady = true;
}

async function uploadBannerFile(file) {
	const form = new FormData();
	form.append("files", file);
	const res = await fetch(`${SPIDER_PROXY_API}/upload`, {
		method: "POST",
		body: form,
	});
	const data = await res.json();
	let fileId =
		data?.files?.[0]?.id ||
		data?.data?.files?.[0]?.id ||
		(Array.isArray(data) && data[0]?.id) ||
		data?.id;
	if (fileId) return `${SPIDER_PROXY_API}/file/${fileId}`;
	if (data?.url) return data.url;
	throw new Error("No se pudo obtener la URL de la imagen subida");
}

document.addEventListener("DOMContentLoaded", async () => {
	// 1. Check Auth (by trying to access a protected route, e.g. export)
	// If we fail here, redirect to login
	try {
		const check = await apiFetch("/api/admin/export/productos");
		if (
			check.url.includes("login") ||
			check.status === 401 ||
			check.status === 403
		) {
			window.location.href = "login.html";
			return;
		}
	} catch (e) {
		// If error is network, well... user will see empty stuff
	}

	// Bind Listeners
	document.getElementById("logoutBtn").addEventListener("click", async () => {
		await apiFetch("/logout");
		window.location.href = "index.html";
	});

	// Valid buttons mapping
	document.getElementById("btn-tab-productos").onclick = () =>
		openTab("tab-productos", "productos");
	document.getElementById("btn-tab-ventas").onclick = () =>
		openTab("tab-ventas", "ventas");
	document.getElementById("btn-tab-servicios").onclick = () =>
		openTab("tab-servicios", "servicios");
	document.getElementById("btn-tab-banners").onclick = () =>
		openTab("tab-banners", "banners");
	document.getElementById("btn-tab-horarios").onclick = () =>
		openTab("tab-horarios", "horarios");
	document.getElementById("btn-tab-config").onclick = () =>
		openTab("tab-config", "config");
	document.getElementById("btn-tab-sorteo").onclick = () =>
		openTab("tab-sorteo", "sorteo");
	document.getElementById("btn-tab-juegos").onclick = () =>
		openTab("tab-juegos", "juegos");

	document.getElementById("btnAddProductos").onclick = () =>
		showForm("productos");
	document.getElementById("btnAddVentas").onclick = () => showForm("ventas");
	document.getElementById("btnAddServicios").onclick = () =>
		showForm("servicios");
	document.getElementById("btnAddBanners").onclick = () =>
		showForm("banners");

	document.getElementById("productForm").onsubmit = saveProduct;
	document.getElementById("modalCancelBtn").onclick = hideForm;
	document.getElementById("horariosForm").onsubmit = saveHorarios;

	// Config buttons
	document.querySelectorAll(".btn-export").forEach((btn) => {
		btn.onclick = () => exportData(btn.dataset.type);
	});
	document.querySelectorAll(".btn-import").forEach((btn) => {
		btn.onclick = () => importData(btn.dataset.type);
	});
	document.querySelectorAll(".btn-clear").forEach((btn) => {
		btn.onclick = () => clearData(btn.dataset.type);
	});

	// Close modal on outside click
	window.onclick = function (event) {
		const modal = document.getElementById("productModal");
		if (event.target == modal) hideForm();
	};

	// Initial Load
	loadProductos();
});

// --- Tabs Logic ---
function openTab(tabId, type) {
	document
		.querySelectorAll(".tab-content")
		.forEach((t) => t.classList.remove("active"));
	document
		.querySelectorAll(".tab-btn")
		.forEach((b) => b.classList.remove("active"));

	document.getElementById(tabId).classList.add("active");

	// Set active button
	const btnIds = {
		productos: "btn-tab-productos",
		ventas: "btn-tab-ventas",
		servicios: "btn-tab-servicios",
		banners: "btn-tab-banners",
		horarios: "btn-tab-horarios",
		config: "btn-tab-config",
		sorteo: "btn-tab-sorteo",
		juegos: "btn-tab-juegos",
	};
	if (btnIds[type])
		document.getElementById(btnIds[type]).classList.add("active");

	if (type !== "config" && type !== "sorteo" && type !== "juegos") currentType = type;

	if (type === "horarios") loadHorarios();
	if (type === "ventas") loadVentas();
	if (type === "servicios") loadServicios();
	if (type === "banners") loadBanners();
	if (type === "productos") loadProductos();
	if (type === "sorteo") initSorteoTab();
	if (type === "juegos") initJuegosTab();
}

// --- Loading Data ---
async function loadProductos() {
	const tbody = document.getElementById("productsTable");
	tbody.innerHTML =
		'<tr><td colspan="10" style="text-align:center; padding: 2rem;">Cargando productos...</td></tr>';

	try {
		const res = await apiFetch("/api/productos");
		productos = await res.json();
		renderTable("productos", productos, "productsTable");
	} catch (err) {
		tbody.innerHTML =
			'<tr><td colspan="10" style="text-align:center; color: red;">Error al cargar productos</td></tr>';
		console.error(err);
	}
}

async function loadVentas() {
	const tbody = document.getElementById("ventasTable");
	tbody.innerHTML =
		'<tr><td colspan="10" style="text-align:center; padding: 2rem;">Cargando ventas...</td></tr>';
	try {
		const res = await apiFetch("/api/ventas");
		ventas = await res.json();
		renderTable("ventas", ventas, "ventasTable");
	} catch (err) {
		tbody.innerHTML =
			'<tr><td colspan="10" style="text-align:center; color: red;">Error al cargar ventas</td></tr>';
	}
}

async function loadServicios() {
	const tbody = document.getElementById("serviciosTable");
	tbody.innerHTML =
		'<tr><td colspan="10" style="text-align:center; padding: 2rem;">Cargando servicios...</td></tr>';
	try {
		const res = await apiFetch("/api/servicios");
		servicios = await res.json();
		renderTable("servicios", servicios, "serviciosTable");
	} catch (err) {
		tbody.innerHTML =
			'<tr><td colspan="10" style="text-align:center; color: red;">Error al cargar servicios</td></tr>';
	}
}

async function loadBanners() {
	const tbody = document.getElementById("bannersTable");
	if (!tbody) return;
	tbody.innerHTML =
		'<tr><td colspan="9" style="text-align:center; padding: 2rem;">Cargando banners...</td></tr>';
	try {
		await ensureBannersTable();
		const rows = await spiderQueryAdmin("SELECT * FROM banners_servicios ORDER BY orden ASC, id ASC");
		banners = Array.isArray(rows) ? rows : [];
		renderBannersTable();
	} catch (err) {
		console.error("Error cargando banners:", err);
		tbody.innerHTML =
			'<tr><td colspan="9" style="text-align:center; color: red;">Error al cargar banners</td></tr>';
	}
}

function renderBannersTable() {
	const tbody = document.getElementById("bannersTable");
	if (!tbody) return;
	tbody.innerHTML = "";
	if (!banners.length) {
		tbody.innerHTML =
			'<tr><td colspan="9" style="text-align:center; padding: 2rem; color: #666;">No hay banners cargados.</td></tr>';
		return;
	}
	banners.forEach((b) => {
		const imgSrc =
			b.img && (b.img.startsWith("http://") || b.img.startsWith("https://"))
				? `${API_URL}/api/proxy-image?url=${encodeURIComponent(b.img)}`
				: b.img || "./assets/img/logo.png";
		const tr = document.createElement("tr");
		tr.innerHTML = `
			<td data-label="ID">${b.id}</td>
			<td data-label="Imagen"><img src="${imgSrc}" alt="${b.title}" loading="lazy" decoding="async" onerror="this.onerror=null; this.src='./assets/img/logo.png';"></td>
			<td data-label="Título"><strong>${b.title || ""}</strong></td>
			<td data-label="Descripción">${b.description || ""}</td>
			<td data-label="Botón CTA">${b.cta_text || "Consultar"}</td>
			<td data-label="Enlace" style="max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${b.cta_link || "WhatsApp automático"}</td>
			<td data-label="Orden">${b.orden ?? 0}</td>
			<td data-label="Estado">${Number(b.active) ? "✅ Activo" : "⏸️ Oculto"}</td>
			<td data-label="Acciones" class="actions">
				<button class="edit-btn" data-action="edit" data-type="banners" data-id="${b.id}">Editar</button>
				<button class="delete-btn" data-action="delete" data-type="banners" data-id="${b.id}">Eliminar</button>
			</td>
		`;
		tbody.appendChild(tr);
	});

	tbody.querySelectorAll('button[data-action="edit"]').forEach((btn) => {
		btn.onclick = () => editItem("banners", Number(btn.dataset.id));
	});
	tbody.querySelectorAll('button[data-action="delete"]').forEach((btn) => {
		btn.onclick = () => deleteItem("banners", Number(btn.dataset.id));
	});
}

async function loadHorarios() {
	try {
		const res = await apiFetch("/api/horarios");
		horarios = await res.json();
		renderHorariosForm();
	} catch (err) {
		alert("Error cargando horarios");
	}
}

function renderTable(type, data, tableId) {
	const tbody = document.getElementById(tableId);
	tbody.innerHTML = "";
	data.forEach((p) => {
		const tr = document.createElement("tr");
		tr.innerHTML = `
            <td data-label="ID">${p.id}</td>
            <td data-label="Imagen"><img src="${p.img && (p.img.startsWith('http://') || p.img.startsWith('https://')) ? `${API_URL}/api/proxy-image?url=${encodeURIComponent(p.img)}` : (p.img || './assets/img/logo.png')}" alt="${p.name}" loading="lazy" decoding="async" onerror="this.onerror=null; this.src='./assets/img/logo.png';"></td>
            <td data-label="Nombre">${p.name}</td>
            <td>${p.description}</td>
            <td data-label="Precio">$${p.precio}</td>
            <td>${p.categoria}</td>
            <td>${p.stock}</td>
            <td>${p.marca}</td>
            <td>${p.modelo}</td>
            <td data-label="Acciones" class="actions">
                <button class="edit-btn" data-action="edit" data-type="${type}" data-id="${p.id}">Editar</button>
                <button class="delete-btn" data-action="delete" data-type="${type}" data-id="${p.id}">Eliminar</button>
            </td>
        `;
		tbody.appendChild(tr);
	});

	// Bind buttons in table
	tbody.querySelectorAll('button[data-action="edit"]').forEach((btn) => {
		btn.onclick = () => editItem(btn.dataset.type, Number(btn.dataset.id));
	});
	tbody.querySelectorAll('button[data-action="delete"]').forEach((btn) => {
		btn.onclick = () => deleteItem(btn.dataset.type, Number(btn.dataset.id));
	});
}

// --- Modal & Forms ---
function showForm(type, edit = false) {
	currentType = type;
	document.getElementById("productModal").style.display = "flex";
	document.getElementById("modalTitle").textContent = edit
		? `Editar ${type}`
		: `Agregar ${type}`;
	if (!edit) {
		document.getElementById("productForm").reset();
		document.getElementById("productId").value = "";
	}

	// Toggle fields based on type
	const isService = type === "servicios";
	const isBanner = type === "banners";
	const hideProductFields = isService || isBanner;
	const fieldsToToggle = ["categoria", "stock", "marca", "modelo"];

	fieldsToToggle.forEach((id) => {
		const el = document.getElementById(id);
		if (el) {
			el.style.display = hideProductFields ? "none" : "block";
			el.required = !hideProductFields;
		}
	});

	// Price is hidden for banners, optional for services
	const priceEl = document.getElementById("precio");
	if (priceEl) {
		priceEl.style.display = isBanner ? "none" : "block";
		priceEl.required = !hideProductFields;
		priceEl.placeholder = isService ? "Precio (Opcional)" : "Precio";
	}

	const bannerWrap = document.getElementById("bannerFieldsWrap");
	if (bannerWrap) {
		bannerWrap.style.display = isBanner ? "flex" : "none";
	}
	const nameEl = document.getElementById("name");
	if (nameEl) {
		nameEl.placeholder = isBanner ? "Título del Banner" : "Nombre";
	}
}

function hideForm() {
	document.getElementById("productModal").style.display = "none";
}

function editItem(type, id) {
	let item;
	if (type === "productos") item = productos.find((p) => p.id === id);
	if (type === "ventas") item = ventas.find((p) => p.id === id);
	if (type === "servicios") item = servicios.find((p) => p.id === id);
	if (type === "banners") item = banners.find((b) => Number(b.id) === id);

	if (!item) return;
	showForm(type, true);
	document.getElementById("productId").value = item.id;
	document.getElementById("name").value = type === "banners" ? item.title : item.name;
	document.getElementById("img").value = item.img || "";
	document.getElementById("description").value = item.description || "";
	if (type === "banners") {
		document.getElementById("ctaText").value = item.cta_text || "";
		document.getElementById("ctaLink").value = item.cta_link || "";
		document.getElementById("bannerOrden").value = item.orden ?? 1;
		document.getElementById("bannerActive").checked = Boolean(Number(item.active));
	} else {
		document.getElementById("precio").value = item.precio;
		document.getElementById("categoria").value = item.categoria;
		document.getElementById("stock").value = item.stock;
		document.getElementById("marca").value = item.marca;
		document.getElementById("modelo").value = item.modelo;
	}
}

// --- CRUD Operations ---

async function saveProduct(event) {
	event.preventDefault();

	if (currentType === "banners") {
		try {
			await ensureBannersTable();
			const id = document.getElementById("productId").value;
			const title = document.getElementById("name").value.trim();
			const description = document.getElementById("description").value.trim();
			const ctaText = document.getElementById("ctaText").value.trim() || "Consultar Servicio";
			const ctaLink = document.getElementById("ctaLink").value.trim();
			const orden = parseInt(document.getElementById("bannerOrden").value, 10) || 0;
			const active = document.getElementById("bannerActive").checked ? 1 : 0;

			let imgUrl = document.getElementById("img").value.trim();
			const fileInput = document.getElementById("imgFile");
			if (fileInput.files.length > 0) {
				imgUrl = await uploadBannerFile(fileInput.files[0]);
			}
			if (!imgUrl) {
				alert("Ingresá una URL de imagen o seleccioná un archivo.");
				return;
			}

			if (id) {
				await spiderQueryAdmin(`
					UPDATE banners_servicios
					SET title=${escSql(title)}, description=${escSql(description)}, img=${escSql(imgUrl)},
						cta_text=${escSql(ctaText)}, cta_link=${escSql(ctaLink)}, orden=${orden}, active=${active}
					WHERE id=${Number(id)}
				`);
			} else {
				await spiderQueryAdmin(`
					INSERT INTO banners_servicios (title, description, img, cta_text, cta_link, orden, active)
					VALUES (${escSql(title)}, ${escSql(description)}, ${escSql(imgUrl)}, ${escSql(ctaText)}, ${escSql(ctaLink)}, ${orden}, ${active})
				`);
			}
			hideForm();
			await loadBanners();
		} catch (err) {
			console.error("Error guardando banner:", err);
			alert("Error al guardar el banner: " + err.message);
		}
		return;
	}

	const formData = new FormData();
	formData.append("id", document.getElementById("productId").value || "");
	formData.append("name", document.getElementById("name").value);
	formData.append("description", document.getElementById("description").value);

	const priceVal = document.getElementById("precio").value;
	formData.append("precio", priceVal ? priceVal : "0");

	if (currentType !== "servicios") {
		formData.append("categoria", document.getElementById("categoria").value);
		formData.append("stock", document.getElementById("stock").value);
		formData.append("marca", document.getElementById("marca").value);
		formData.append("modelo", document.getElementById("modelo").value);
	}

	const fileInput = document.getElementById("imgFile");
	if (fileInput.files.length > 0) {
		formData.append("imgFile", fileInput.files[0]);
	} else {
		formData.append("img", document.getElementById("img").value);
	}

	const endpoint = `/api/${currentType}`;

	try {
		await apiFetch(endpoint, {
			method: "POST",
			body: formData, // fetch will set multipart headers automatically
			// Do NOT set Content-Type header manually for FormData!
		});
		hideForm();
		if (currentType === "productos") loadProductos();
		if (currentType === "ventas") loadVentas();
		if (currentType === "servicios") loadServicios();
	} catch (err) {
		alert("Error al guardar");
	}
}

function showConfirmModal(message, onConfirm) {
	const modal = document.getElementById("confirmModal");
	const msgEl = document.getElementById("confirmMessage");
	const yesBtn = document.getElementById("confirmYes");
	const noBtn = document.getElementById("confirmNo");

	msgEl.textContent = message;
	modal.style.display = "flex";

	yesBtn.onclick = () => {
		modal.style.display = "none";
		onConfirm();
	};

	noBtn.onclick = () => {
		modal.style.display = "none";
	};
}

function deleteItem(type, id) {
	showConfirmModal(
		`¿Seguro que deseas eliminar este item de ${type}?`,
		async () => {
			try {
				if (type === "banners") {
					await spiderQueryAdmin(`DELETE FROM banners_servicios WHERE id=${Number(id)}`);
					await loadBanners();
					return;
				}
				const res = await apiFetch(`/api/${type}/${id}`, { method: "DELETE" });

				if (!res.ok) {
					const errorData = await res.json();
					alert("Error: " + (errorData.error || "No se pudo eliminar"));
					return;
				}

				if (type === "productos") await loadProductos();
				if (type === "ventas") await loadVentas();
				if (type === "servicios") await loadServicios();
			} catch (err) {
				console.error("Error en deleteItem:", err);
				alert("Error al eliminar");
			}
		}
	);
}

// --- Horarios ---
const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function normalizeTime24(t) {
	if (!t) return "";
	const match = String(t).trim().match(/^(\d{1,2}):(\d{2})/);
	if (!match) return "";
	const hh = Math.max(0, Math.min(23, parseInt(match[1], 10)));
	const mm = Math.max(0, Math.min(59, parseInt(match[2], 10)));
	return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function renderHorariosForm() {
	const container = document.getElementById("horariosList");
	container.innerHTML = "";

	horarios.forEach((h, index) => {
		const div = document.createElement("div");
		div.style.display = "flex";
		div.style.alignItems = "center";
		div.style.gap = "0.5rem";
		div.style.padding = "0.5rem";
		div.style.background = "#f9f9f9";
		div.style.borderRadius = "4px";
		div.style.flexWrap = "wrap";

		div.innerHTML = `
            <span style="width: 80px; font-weight: bold;">${h.day}</span>
            <label style="display: flex; align-items: center; gap: 0.3rem; margin: 0;">
                <input type="checkbox" data-index="${index}" class="closed-chk" ${h.closed ? "checked" : ""}> Cerrado
            </label>
            <input type="text" inputmode="numeric" maxlength="5" placeholder="00:00"
                pattern="^([01]\\d|2[0-3]):[0-5]\\d$" title="Formato 24 horas (HH:MM)"
                value="${normalizeTime24(h.open)}" ${h.closed ? "disabled" : ""}
                id="open-${index}" class="time-24h"
                style="width: 76px; text-align: center; padding: 0.35rem; border: 1px solid #ccc; border-radius: 4px;">
            <span>a</span>
            <input type="text" inputmode="numeric" maxlength="5" placeholder="00:00"
                pattern="^([01]\\d|2[0-3]):[0-5]\\d$" title="Formato 24 horas (HH:MM)"
                value="${normalizeTime24(h.close)}" ${h.closed ? "disabled" : ""}
                id="close-${index}" class="time-24h"
                style="width: 76px; text-align: center; padding: 0.35rem; border: 1px solid #ccc; border-radius: 4px;">
            <span style="font-size: 0.8rem; color: #666;">hs (24h)</span>
        `;
		container.appendChild(div);
	});

	// Re-bind change events for checkboxes
	container.querySelectorAll(".closed-chk").forEach((chk) => {
		chk.onchange = (e) =>
			toggleClosed(Number(e.target.dataset.index), e.target.checked);
	});

	// Máscara HH:MM en tiempo real y normalización al salir del campo
	container.querySelectorAll(".time-24h").forEach((input) => {
		input.addEventListener("input", (e) => {
			const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
			e.target.value = digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
			e.target.setCustomValidity("");
		});
		input.addEventListener("blur", (e) => {
			const val = e.target.value.trim();
			if (!val) return;
			const digits = val.replace(/\D/g, "");
			const formatted = digits.length === 3
				? `0${digits[0]}:${digits.slice(1)}`
				: digits.length === 4
					? `${digits.slice(0, 2)}:${digits.slice(2)}`
					: val;
			e.target.value = formatted;
			e.target.setCustomValidity(
				TIME_24H_REGEX.test(formatted) ? "" : "Ingresá una hora válida en formato 24h (00:00 a 23:59)"
			);
		});
	});
}

function toggleClosed(index, isClosed) {
	const openInput = document.getElementById(`open-${index}`);
	const closeInput = document.getElementById(`close-${index}`);
	openInput.disabled = isClosed;
	closeInput.disabled = isClosed;
	horarios[index].closed = isClosed;
}

async function saveHorarios(e) {
	e.preventDefault();
	for (let index = 0; index < horarios.length; index++) {
		const h = horarios[index];
		if (!h.closed) {
			const openVal = document.getElementById(`open-${index}`).value.trim();
			const closeVal = document.getElementById(`close-${index}`).value.trim();
			if (!TIME_24H_REGEX.test(openVal) || !TIME_24H_REGEX.test(closeVal)) {
				alert(`Horario inválido en ${h.day}. Usá formato 24 horas HH:MM (00:00 a 23:59).`);
				return;
			}
			h.open = openVal;
			h.close = closeVal;
		}
	}

	try {
		const res = await apiFetch("/api/horarios", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(horarios),
		});

		if (res.ok) {
			alert("Horarios guardados correctamente");
		} else {
			alert("Error al guardar");
		}
	} catch (err) {
		console.error(err);
		alert("Error de conexión");
	}
}

// --- Config ---
function exportData(type) {
	// We direct the browser to the URL.
	// If it requires auth, the cookie should handle it if SameSite=None is set.
	// However, window.location.href won't easily attach Bearer tokens if we used them (we don't).
	// It relies on cookies.
	window.location.href = `${API_BASE_URL}/admin/export/${type}`;
}

async function importData(type) {
	const fileInput = document.getElementById(`import-${type}`);
	if (!fileInput.files.length) {
		alert("Selecciona un archivo JSON primero");
		return;
	}

	const formData = new FormData();
	formData.append("file", fileInput.files[0]);

	try {
		const res = await apiFetch(`/api/admin/import/${type}`, {
			method: "POST",
			body: formData,
		});
		const data = await res.json();
		if (data.ok) {
			alert(`Importación exitosa. ${data.count} items procesados.`);
			fileInput.value = "";
			// Reload if current tab matches
			if (type === "productos") loadProductos();
			if (type === "ventas") loadVentas();
			if (type === "servicios") loadServicios();
			if (type === "horarios") loadHorarios();
		} else {
			alert("Error: " + data.error);
		}
	} catch (err) {
		alert("Error al importar");
	}
}

function clearData(type) {
	showConfirmModal(
		`¿ESTÁS SEGURO? Esto borrará TODOS los datos de ${type}. Esta acción no se puede deshacer.`,
		async () => {
			try {
				const res = await apiFetch(`/api/admin/clear/${type}`, {
					method: "DELETE",
				});
				if (res.ok) {
					alert(`Datos de ${type} eliminados/restaurados.`);
					if (type === "productos") loadProductos();
					if (type === "ventas") loadVentas();
					if (type === "servicios") loadServicios();
					if (type === "horarios") loadHorarios();
				} else {
					alert("Error al limpiar datos");
				}
			} catch (err) {
				alert("Error de conexión");
			}
		}
	);
}
