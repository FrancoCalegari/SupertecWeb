(function () {
	"use strict";

	const CURRENT_VERSION = "v1.1.5";
	const STORAGE_KEY = "siteVersion";
	const RELOAD_GUARD_KEY = "siteVersionReloaded";
	const LOG = "[Supertec Lite]";

	const CORE_ASSETS = [
		"./",
		"./index.html",
		"./juegos.html",
		"./assets/css/styles.css",
		"./assets/css/responsive.css",
		"./assets/css/juegos.css",
		"./assets/css/styles.css?v=1.1.5",
		"./assets/css/responsive.css?v=1.1.5",
		"./assets/css/juegos.css?v=1.1.5",
		"./assets/js/version_control.js",
		"./assets/js/version_control.js?v=1.1.5",
		"./assets/js/background.js",
		"./assets/js/background.js?v=1.1.5",
		"./assets/js/demoproductos.js",
		"./assets/js/demoproductos.js?v=1.1.5",
		"./assets/js/hours.js",
		"./assets/js/hours.js?v=1.1.5",
		"./assets/js/easteregg.js",
		"./assets/js/easteregg.js?v=1.1.5",
		"./assets/js/juegos-shared.js?v=1.1.5",
		"./assets/js/juegos.js?v=1.1.5",
	];

	function log(msg) {
		console.log(`${LOG} ${msg}`);
	}
	function warn(msg) {
		console.warn(`${LOG} ${msg}`);
	}

	/**
	 * Detecta navegadores Chrome / Chromium (Desktop, Android, iOS CriOS, Edge, Opera).
	 */
	function isChromeBrowser() {
		const ua = navigator.userAgent || "";
		return Boolean(window.chrome) || /\b(Chrome|CriOS|Chromium|Edg|OPR)\b/i.test(ua);
	}

	/**
	 * Limpia la Cache API (caché de Service Workers y fetch cacheado).
	 */
	async function clearCacheAPI() {
		if (!("caches" in window)) return;
		try {
			const names = await caches.keys();
			await Promise.all(names.map((name) => caches.delete(name)));
			if (names.length > 0) {
				log(`Cache API: ${names.length} entrada(s) eliminada(s).`);
			}
		} catch (e) {
			warn(`Cache API no pudo limpiarse: ${e.message}`);
		}
	}

	/**
	 * Desregistra todos los Service Workers activos.
	 */
	async function unregisterServiceWorkers() {
		if (!("serviceWorker" in navigator)) return;
		try {
			const registrations = await navigator.serviceWorker.getRegistrations();
			await Promise.all(registrations.map((r) => r.unregister()));
			if (registrations.length > 0) {
				log(`Service Workers: ${registrations.length} desregistrado(s).`);
			}
		} catch (e) {
			warn(`Service Workers no pudieron desregistrarse: ${e.message}`);
		}
	}

	/**
	 * Limpia localStorage conservando únicamente la versión actual.
	 */
	function clearLocalStorage(versionToKeep) {
		try {
			localStorage.clear();
			localStorage.setItem(STORAGE_KEY, versionToKeep);
			log("localStorage limpiado.");
		} catch (e) {
			warn(`localStorage no pudo limpiarse: ${e.message}`);
		}
	}

	/**
	 * Limpia sessionStorage conservando el guardia anti-bucle de recarga.
	 */
	function clearSessionStorage(guardVersion) {
		try {
			sessionStorage.clear();
			if (guardVersion) {
				sessionStorage.setItem(RELOAD_GUARD_KEY, guardVersion);
			}
			log("sessionStorage limpiado.");
		} catch (e) {
			warn(`sessionStorage no pudo limpiarse: ${e.message}`);
		}
	}

	/**
	 * Fuerza en Chrome/Chromium la revalidación del caché HTTP en disco
	 * reescribiendo las entradas cacheadas con { cache: "reload" }.
	 */
	async function purgeHttpDiskCache() {
		const targets = new Set(CORE_ASSETS);
		try {
			const cleanPath = window.location.pathname || "/";
			targets.add(cleanPath);
			document
				.querySelectorAll('link[rel="stylesheet"][href], script[src]')
				.forEach((el) => {
					const raw = el.getAttribute("href") || el.getAttribute("src");
					if (!raw) return;
					try {
						const parsed = new URL(raw, window.location.origin);
						if (parsed.origin === window.location.origin) {
							targets.add(parsed.pathname + parsed.search);
						}
					} catch {
						// Ignorar URLs inválidas
					}
				});
		} catch {
			// Ignorar errores de inspección DOM temprana
		}

		const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
		const timer = controller ? setTimeout(() => controller.abort(), 2500) : null;

		try {
			await Promise.allSettled(
				Array.from(targets).map((target) =>
					fetch(target, {
						cache: "reload",
						credentials: "same-origin",
						signal: controller ? controller.signal : undefined,
					})
				)
			);
			log(`HTTP disk cache revalidado (${targets.size} recursos).`);
		} catch {
			// Timeout o red lenta: continuar con la recarga
		} finally {
			if (timer) clearTimeout(timer);
		}
	}

	/**
	 * Fuerza recarga completa con parámetro cache-busting en la URL.
	 */
	function forceReload(targetVersion) {
		const url = new URL(window.location.href);
		if (url.searchParams.get("_v") === targetVersion) {
			url.searchParams.set("_cb", String(Date.now()));
		} else {
			url.searchParams.set("_v", targetVersion);
		}
		log(`Recargando toda la web hacia: ${url.toString()}`);
		window.location.replace(url.toString());
	}

	/**
	 * Limpia los parámetros _v / _cb de la URL sin recargar (historial limpio).
	 */
	function cleanUrlParam() {
		try {
			const url = new URL(window.location.href);
			if (url.searchParams.has("_v") || url.searchParams.has("_cb")) {
				url.searchParams.delete("_v");
				url.searchParams.delete("_cb");
				history.replaceState(null, "", url.pathname + (url.search || "") + url.hash);
				log("Parámetros de cache-busting eliminados de la URL.");
			}
		} catch {
			// No crítico
		}
	}

	/**
	 * Ejecuta la limpieza total de cachés y recarga forzada.
	 */
	async function purgeAndReload(targetVersion) {
		try {
			localStorage.setItem(STORAGE_KEY, targetVersion);
		} catch (e) {
			warn("No se pudo escribir en localStorage.");
		}

		clearSessionStorage(targetVersion);
		clearLocalStorage(targetVersion);

		await Promise.all([
			clearCacheAPI(),
			unregisterServiceWorkers(),
			purgeHttpDiskCache(),
		]);

		forceReload(targetVersion);
	}

	/**
	 * Verifica version.json en el servidor sin caché por si el HTML estuvo cacheado.
	 */
	async function checkRemoteManifest() {
		try {
			const res = await fetch(`./version.json?_ts=${Date.now()}`, {
				cache: "no-store",
				credentials: "same-origin",
			});
			if (!res.ok) return;
			const data = await res.json();
			if (data && data.version && data.version !== CURRENT_VERSION) {
				warn(`Nueva versión remota detectada (${data.version} != ${CURRENT_VERSION}). Recargando...`);
				await purgeAndReload(data.version);
			}
		} catch {
			// Sin red o archivo ausente: no bloquear
		}
	}

	async function run() {
		log(`Verificando versión (${CURRENT_VERSION})...`);

		let storedVersion = null;
		let reloadGuard = null;
		try {
			storedVersion = localStorage.getItem(STORAGE_KEY);
		} catch {
			warn("No se pudo leer localStorage.");
		}
		try {
			reloadGuard = sessionStorage.getItem(RELOAD_GUARD_KEY);
		} catch {
			// Ignorar si sessionStorage está restringido
		}

		const chrome = isChromeBrowser();
		const url = new URL(window.location.href);
		const urlVersion = url.searchParams.get("_v");

		// Si ya recargamos en esta pestaña para CURRENT_VERSION, evitar bucle infinito
		if (reloadGuard === CURRENT_VERSION && urlVersion === CURRENT_VERSION) {
			try {
				localStorage.setItem(STORAGE_KEY, CURRENT_VERSION);
			} catch {
				// No crítico
			}
			cleanUrlParam();
			checkRemoteManifest();
			return;
		}

		// Si coincide la versión guardada, limpiar URL y validar manifiesto remoto
		if (storedVersion === CURRENT_VERSION) {
			log(`Versión coincide (${CURRENT_VERSION}). Sin cambios.`);
			cleanUrlParam();
			checkRemoteManifest();
			return;
		}

		// No se detecta la versión actual (null/ausente o versión anterior):
		// Forzar recarga completa en navegadores Chrome (y resto de navegadores con caché)
		warn(
			`Versión no detectada o desactualizada (${storedVersion || "ninguna"} → ${CURRENT_VERSION})` +
				(chrome ? " [Chrome/Chromium]" : "") +
				". Limpiando caché y forzando recarga..."
		);

		await purgeAndReload(CURRENT_VERSION);
	}

	run();
})();
