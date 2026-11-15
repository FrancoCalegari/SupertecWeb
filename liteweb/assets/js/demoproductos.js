import { apiFetch, API_URL } from "./api.js";

document.addEventListener("DOMContentLoaded", () => {
	const productosContainer = document.getElementById("productos-container");
	const ofertasContainer = document.getElementById("ofertas-container");

	// 🔹 Número de WhatsApp (cámbialo por el tuyo con código de país, sin + ni 00)
	const whatsappNumber = "5492615031101";
	const FALLBACK_IMG = "./assets/img/logo.png";

	// Loader HTML
	const loaderHTML = `
        <div class="loader">
            <div class="spinner"></div>
            <p>Cargando...</p>
        </div>
    `;

	function getProxyImgUrl(url) {
		if (!url) return FALLBACK_IMG;
		if (url.startsWith("http://") || url.startsWith("https://")) {
			return `${API_URL}/api/proxy-image?url=${encodeURIComponent(url)}`;
		}
		return url;
	}

	if (productosContainer) productosContainer.innerHTML = loaderHTML;
	if (ofertasContainer) ofertasContainer.innerHTML = loaderHTML;

	apiFetch("/api/productos")
		.then((response) => {
			if (!response.ok) throw new Error("Error al cargar el JSON");
			return response.json();
		})
		.then((productos) => {
			/* ======================
               Render de Productos agrupados por Categoría
            ====================== */
			if (productosContainer) {
				productosContainer.innerHTML = ""; // 🔹 Limpio loader

				// Agrupar por categoría
				const categorias = {};
				productos.forEach((producto) => {
					if (!categorias[producto.categoria]) {
						categorias[producto.categoria] = [];
					}
					categorias[producto.categoria].push(producto);
				});

				// Renderizar secciones
				Object.keys(categorias).forEach((categoria) => {
					const section = document.createElement("section");
					section.classList.add("categoria-section");

					const title = document.createElement("h2");
					title.textContent = categoria;
					section.appendChild(title);

					const grid = document.createElement("div");
					grid.classList.add("productos-grid");

					categorias[categoria].forEach((producto) => {
						const precioFinal =
							producto.descuento > 0
								? producto.precio - (producto.precio * producto.descuento) / 100
								: producto.precio;

						const card = document.createElement("div");
						card.classList.add("producto-card");
						card.setAttribute("data-id", producto.id);

						card.innerHTML = `
                            <img src="${getProxyImgUrl(producto.img)}" alt="${producto.name}" loading="lazy" decoding="async" onerror="this.onerror=null; this.src='${FALLBACK_IMG}';">
                            <h3>${producto.name}</h3>
                            <p class="descripcion">${producto.description}</p>
                            ${
															producto.descuento > 0
																? `<p class="precio">
                                    <span class="precio-original">$${producto.precio.toLocaleString(
																			"es-AR"
																		)}</span>
                                    <span class="precio-descuento">$${precioFinal.toLocaleString(
																			"es-AR"
																		)}</span>
                                    <span class="badge-descuento">-${
																			producto.descuento
																		}%</span>
                                   </p>`
																: `<p class="precio">Desde $${producto.precio.toLocaleString(
																		"es-AR"
																  )}</p>`
														}
                            <button class="btn btn-comprar">Consultar</button>
                        `;

						// 🔹 Evento botón WhatsApp
						card.querySelector(".btn-comprar").addEventListener("click", () => {
							const mensaje = `Buen dia quisiera consultar sobre este producto:\n\n📌 *${
								producto.name
							}*\n🏷️ Marca: ${producto.marca}\n🔖 Modelo: ${
								producto.modelo
							}\n💰 Precio: $${precioFinal.toLocaleString("es-AR")}`;
							const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
								mensaje
							)}`;
							window.open(url, "_blank");
						});

						grid.appendChild(card);
					});

					section.appendChild(grid);
					productosContainer.appendChild(section);
				});
			}

			/* ======================
               Render de Ofertas (Random con descuento)
            ====================== */
			if (ofertasContainer) {
				ofertasContainer.innerHTML = ""; // 🔹 Limpio loader

				const productosAleatorios = [...productos]
					.sort(() => 0.5 - Math.random())
					.slice(0, 4);

				productosAleatorios.forEach((producto) => {
					const precioFinal =
						producto.descuento > 0
							? producto.precio - (producto.precio * producto.descuento) / 100
							: producto.precio;

					const ofertaCard = document.createElement("div");
					ofertaCard.classList.add("oferta-card");
					ofertaCard.setAttribute("data-id", producto.id);

					ofertaCard.innerHTML = `
                        <img src="${getProxyImgUrl(producto.img)}" alt="${producto.name}" loading="lazy" decoding="async" onerror="this.onerror=null; this.src='${FALLBACK_IMG}';">
                        <h3>${producto.name}</h3>
                        <p class="descripcion">${producto.description}</p>
                    `;

					ofertasContainer.appendChild(ofertaCard);
				});
			}
		})
		.catch((error) => {
			console.error("Error cargando productos:", error);
			if (ofertasContainer)
				ofertasContainer.innerHTML = "<p>Error al cargar las ofertas.</p>";
		});

	// Fetch Ventas
		// Fetch Ventas
	const ventasContainer = document.getElementById("ventas-container");
	if (ventasContainer) {
		ventasContainer.innerHTML = loaderHTML;
		apiFetch("/api/ventas")
			.then((res) => res.json())
			.then((ventas) => {
				ventasContainer.innerHTML = "";
				ventas.forEach((venta) => {
					const card = document.createElement("div");
					card.classList.add("oferta-card"); 
					
                    // 1. ELIMINADO: La l�nea que mostraba el precio en la tarjeta (<p class="precio">...)
					card.innerHTML = `
                        <img src="${getProxyImgUrl(venta.img)}" alt="${venta.name}" loading="lazy" decoding="async" onerror="this.onerror=null; this.src='${FALLBACK_IMG}';">
                        <h3>${venta.name}</h3>
                        <p class="descripcion">${venta.description}</p>
                        <p class="precio">Desde $${venta.precio ? venta.precio.toLocaleString("es-AR") : ""}</p>
                        <button class="btn btn-comprar">Consultar</button>
                    `;
					
					card.querySelector(".btn-comprar").addEventListener("click", () => {
						// 2. ELIMINADO: El precio dentro del string del mensaje
						const mensaje = `SuperTec Web - Quisiera consultar sobre este producto del local:\n\n *${
							venta.name
						}*\n Marca: ${venta.marca}\n Modelo: ${
							venta.modelo
						}`;
                        
						const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
							mensaje
						)}`;
						window.open(url, "_blank");
					});
					ventasContainer.appendChild(card);
				});
			})
			.catch((err) => {
				console.error("Error loading ventas", err);
				ventasContainer.innerHTML = "<p>Error al cargar ventas.</p>";
			});
	}


	// Fetch Servicios
	const serviciosContainer = document.getElementById(
		"servicios-ventas-container"
	);
	if (serviciosContainer) {
		serviciosContainer.innerHTML = loaderHTML;
		apiFetch("/api/servicios")
			.then((res) => res.json())
			.then((servicios) => {
				serviciosContainer.innerHTML = "";
				servicios.forEach((servicio) => {
					const card = document.createElement("div");
					card.classList.add("oferta-card"); // Reutilizamos estilo

					let priceHtml = "";
					if (servicio.precio && servicio.precio > 0) {
						priceHtml = `<p class="precio">Desde $${servicio.precio.toLocaleString(
							"es-AR"
						)}</p>`;
					}

					card.innerHTML = `
                        <img src="${getProxyImgUrl(servicio.img)}" alt="${servicio.name}" loading="lazy" decoding="async" onerror="this.onerror=null; this.src='${FALLBACK_IMG}';">
                        <h3>${servicio.name}</h3>
                        <p class="descripcion">${servicio.description}</p>
                        ${priceHtml}
                        <button class="btn btn-comprar">Consultar</button>
                    `;
					// 🔹 Evento botón WhatsApp
					card.querySelector(".btn-comprar").addEventListener("click", () => {
						let mensaje = `SuperTec Web - Quisiera Consultar por el servicio de: ${servicio.name}`;
						if (servicio.precio && servicio.precio > 0) {
							mensaje += ` $${servicio.precio.toLocaleString("es-AR")}`;
						}
						const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
							mensaje
						)}`;
						window.open(url, "_blank");
					});
					serviciosContainer.appendChild(card);
				});
			})
			.catch((err) => {
				console.error("Error loading servicios", err);
				serviciosContainer.innerHTML = "<p>Error al cargar servicios.</p>";
			});
	}

	/* ==========================================================
	   Carrusel de Banners de Servicios (Post-Hero)
	========================================================== */
	const SPIDER_PROXY_QUERY = `${API_URL}/api/spider-proxy/query`;
	const DB_SUPERTEC = "sw_Franco Calegari_supertec";
	const DB_REVIEWS = "sw_Franco Calegari_ScraperComentarios";

	const DEFAULT_BANNERS = [
		{
			id: 1,
			title: "Reparación de Consolas Next-Gen",
			description: "Servicio especializado en PS5, Xbox Series X/S y Nintendo Switch. Microelectrónica, HDMI, metal líquido y joysticks.",
			img: "./assets/img/sectionsimg/consolas.webp",
			cta_text: "Consultar Servicio",
			cta_link: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hola Supertec! Quisiera consultar por reparación de consolas")}`,
		},
		{
			id: 2,
			title: "Laboratorio de Laptops, Mac y PC Gamer",
			description: "Reparación a nivel componente de motherboards, GPUs, reballing, cambio de pantallas y armado de PC a medida.",
			img: "./assets/img/sectionsimg/laptops.webp",
			cta_text: "Pedir Presupuesto",
			cta_link: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hola Supertec! Quisiera consultar por servicio técnico de Notebook / PC")}`,
		},
		{
			id: 3,
			title: "Servicio Técnico iPhone y Móviles",
			description: "Especialistas en Face ID, placas base, cambio de módulos y baterías con repuestos de máxima calidad.",
			img: "./assets/img/sectionsimg/telefonos.webp",
			cta_text: "Consultar ahora",
			cta_link: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hola Supertec! Quisiera consultar por reparación de iPhone / celular")}`,
		},
		{
			id: 4,
			title: "Instalación de Cámaras de Seguridad",
			description: "Venta, instalación y configuración de sistemas CCTV y cámaras IP con monitoreo en vivo desde tu celular.",
			img: "./assets/img/sectionsimg/camaras.webp",
			cta_text: "Asesoramiento Gratis",
			cta_link: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hola Supertec! Quisiera asesoramiento sobre cámaras de seguridad")}`,
		},
	];

	function escHtml(str) {
		const d = document.createElement("div");
		d.textContent = String(str ?? "");
		return d.innerHTML;
	}

	async function spiderSelect(database, query) {
		const res = await fetch(SPIDER_PROXY_QUERY, {
			method: "POST",
			headers: { "Content-Type": "application/json", "Accept": "application/json" },
			body: JSON.stringify({ database, query }),
		});
		const data = await res.json();
		return data && Array.isArray(data.result) ? data.result : [];
	}

	const bannersSection = document.getElementById("banners-servicios");
	const bannersTrack = document.getElementById("banners-servicios-track");
	const bannersMarkers = document.getElementById("banners-carousel-markers");
	const bannersStatus = document.getElementById("banners-carousel-status");

	async function initBannersCarousel() {
		if (!bannersSection || !bannersTrack) return;
		let banners = [];
		try {
			banners = await spiderSelect(
				DB_SUPERTEC,
				"SELECT * FROM banners_servicios WHERE active = 1 ORDER BY orden ASC, id ASC"
			);
		} catch (e) {
			console.warn("Usando banners por defecto:", e);
		}
		if (!banners.length) banners = DEFAULT_BANNERS;

		const total = banners.length;
		bannersTrack.innerHTML = banners
			.map((b, i) => {
				const href =
					b.cta_link && b.cta_link.trim()
						? b.cta_link.trim()
						: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
								`Hola Supertec! Quisiera consultar por el servicio: ${b.title}`
						  )}`;
				const imgAttrs = i === 0 ? "" : 'fetchpriority="low" loading="lazy"';
				return `
				<div class="banner-slide" role="group" aria-roledescription="slide" aria-label="${i + 1} de ${total}" data-marker-name="Ir al banner ${i + 1}: ${escHtml(b.title)}">
					<img class="banner-slide-img" src="${getProxyImgUrl(b.img)}" alt="${escHtml(b.title)}" ${imgAttrs} decoding="async" onerror="this.onerror=null; this.src='./assets/img/sectionsimg/consolas.webp';" />
					<div class="banner-slide-overlay"></div>
					<div class="banner-slide-content">
						<span class="banner-slide-tag"><i class="fa-solid fa-screwdriver-wrench"></i> Servicio Destacado</span>
						<h2>${escHtml(b.title)}</h2>
						<p>${escHtml(b.description)}</p>
						<a href="${escHtml(href)}" target="_blank" rel="noopener" class="btn banner-cta-btn">
							<i class="fa-brands fa-whatsapp"></i> ${escHtml(b.cta_text || "Consultar Servicio")}
						</a>
					</div>
				</div>`;
			})
			.join("");

		const slides = Array.from(bannersTrack.children);
		if (!slides.length) return;

		if (bannersMarkers) {
			bannersMarkers.innerHTML = slides
				.map(
					(s, i) =>
						`<button type="button" class="carousel-marker-dot" aria-label="${s.getAttribute("data-marker-name") || `Ir al banner ${i + 1}`}" ${
							i === 0 ? 'aria-current="true"' : ""
						}></button>`
				)
				.join("");
		}

		const dots = bannersMarkers ? Array.from(bannersMarkers.querySelectorAll("button")) : [];
		const prevBtn = bannersSection.querySelector('button[data-direction="previous"]');
		const nextBtn = bannersSection.querySelector('button[data-direction="next"]');

		let activeIdx = 0;
		let settledIdx = 0;
		let pendingIdx = null;
		let rafId = null;

		function getNearestIndex() {
			const trackCenter = bannersTrack.scrollLeft + bannersTrack.clientWidth / 2;
			let best = 0;
			let minDist = Infinity;
			slides.forEach((slide, idx) => {
				const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
				const dist = Math.abs(slideCenter - trackCenter);
				if (dist < minDist) {
					minDist = dist;
					best = idx;
				}
			});
			return best;
		}

		function setMarkerActive(idx) {
			if (idx === activeIdx && dots[idx]?.getAttribute("aria-current") === "true") return;
			activeIdx = idx;
			dots.forEach((d, i) => {
				if (i === idx) d.setAttribute("aria-current", "true");
				else d.removeAttribute("aria-current");
			});
		}

		function scrollToSlide(targetIdx) {
			if (!slides.length) return;
			const normalized = ((targetIdx % total) + total) % total;
			pendingIdx = normalized;
			setMarkerActive(normalized);
			const targetSlide = slides[normalized];
			const offset =
				targetSlide.offsetLeft -
				(bannersTrack.clientWidth - targetSlide.offsetWidth) / 2 -
				bannersTrack.scrollLeft;
			bannersTrack.scrollBy({ left: offset });
		}

		function onScrollSettled() {
			const idx = getNearestIndex();
			pendingIdx = null;
			setMarkerActive(idx);
			if (idx !== settledIdx) {
				settledIdx = idx;
				if (bannersStatus) {
					bannersStatus.textContent = `Banner ${idx + 1} de ${total}`;
				}
			}
		}

		bannersTrack.addEventListener(
			"scroll",
			() => {
				if (pendingIdx !== null || rafId) return;
				rafId = requestAnimationFrame(() => {
					rafId = null;
					setMarkerActive(getNearestIndex());
				});
			},
			{ passive: true }
		);

		if ("onscrollend" in window) {
			bannersTrack.addEventListener("scrollend", onScrollSettled, { passive: true });
		} else {
			let settleTimer;
			bannersTrack.addEventListener(
				"scroll",
				() => {
					clearTimeout(settleTimer);
					settleTimer = setTimeout(onScrollSettled, 150);
				},
				{ passive: true }
			);
		}

		prevBtn?.addEventListener("click", () => {
			const base = pendingIdx !== null ? pendingIdx : getNearestIndex();
			scrollToSlide(base - 1);
		});

		nextBtn?.addEventListener("click", () => {
			const base = pendingIdx !== null ? pendingIdx : getNearestIndex();
			scrollToSlide(base + 1);
		});

		dots.forEach((dot, i) => {
			dot.addEventListener("click", () => scrollToSlide(i));
		});

		// Auto-advance (respeta prefers-reduced-motion y pausa en hover/foco)
		if (total > 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			let paused = false;
			bannersSection.addEventListener("mouseenter", () => (paused = true));
			bannersSection.addEventListener("mouseleave", () => (paused = false));
			bannersSection.addEventListener("focusin", () => (paused = true));
			bannersSection.addEventListener("focusout", () => (paused = false));
			setInterval(() => {
				if (!paused && document.visibilityState === "visible") {
					const base = pendingIdx !== null ? pendingIdx : getNearestIndex();
					scrollToSlide(base + 1);
				}
			}, 6000);
		}
	}

	initBannersCarousel();

	/* ==========================================================
	   Sección Comentarios Positivos de Google Maps (Pre-FAQs)
	   DB: sw_Franco Calegari_ScraperComentarios | Tabla: google_reviews
	========================================================== */
	const FALLBACK_REVIEWS = [
		{
			author: "Patricio Gerrard",
			author_meta: "Local Guide · 110 opiniones",
			avatar_url: "",
			profile_url: "https://maps.app.goo.gl/4w85V9tjvPkYLWJLA",
			rating: 5,
			relative_date: "Hace 3 meses",
			comment: "Teníamos un problema en un equipo con el puerto HDMI; además de que se debía realizar mantenimiento general del equipo. Nos asesoraron muy bien, el diagnóstico fue certero y realizado en tiempo y forma. Muy conforme.",
		},
		{
			author: "Gabriel Fernandez",
			author_meta: "Cliente verificado",
			avatar_url: "",
			profile_url: "https://maps.app.goo.gl/4w85V9tjvPkYLWJLA",
			rating: 5,
			relative_date: "Hace 3 meses",
			comment: "Llevé a chipear mi Nintendo, excelente trabajo y atención. Se ve que sabe mucho del mundo de las consolas. Muy recomendado.",
		},
		{
			author: "Leandro Eliseche",
			author_meta: "2 opiniones",
			avatar_url: "",
			profile_url: "https://maps.app.goo.gl/4w85V9tjvPkYLWJLA",
			rating: 5,
			relative_date: "Hace un mes",
			comment: "Excelente servicio, resolvieron el problema con rapidez y eficacia. Muy recomendado.",
		},
	];

	const reviewsContainer = document.getElementById("reviews-container");

	async function loadGoogleReviews(showLoader = true) {
		if (!reviewsContainer) return;
		if (showLoader) reviewsContainer.innerHTML = loaderHTML;

		let reviews = [];
		try {
			reviews = await spiderSelect(
				DB_REVIEWS,
				`SELECT author, author_meta, avatar_url, profile_url, rating, relative_date, comment, photo_url, positivity_score
				 FROM google_reviews
				 WHERE rating >= 4 AND comment IS NOT NULL AND TRIM(comment) != ''
				 ORDER BY positivity_score DESC, rank_order ASC
				 LIMIT 12`
			);
		} catch (err) {
			console.warn("Usando fallback de reseñas de Maps:", err);
		}
		if (!reviews.length) reviews = FALLBACK_REVIEWS;

		reviewsContainer.innerHTML = reviews
			.map((r) => {
				const stars = "★".repeat(Math.max(1, Math.min(5, Number(r.rating) || 5)));
				const initial = (r.author || "C").trim().charAt(0).toUpperCase();
				const avatarHtml = r.avatar_url
					? `<img class="review-avatar" src="${getProxyImgUrl(r.avatar_url)}" alt="${escHtml(r.author)}" loading="lazy" decoding="async" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
					   <div class="review-avatar-fallback" style="display:none;">${escHtml(initial)}</div>`
					: `<div class="review-avatar-fallback">${escHtml(initial)}</div>`;

				return `
				<article class="review-card" role="group" aria-roledescription="slide">
					<div class="review-card-top">
						<div class="review-author-box">
							${avatarHtml}
							<div class="review-author-info">
								<h4>${
									r.profile_url
										? `<a href="${escHtml(r.profile_url)}" target="_blank" rel="noopener">${escHtml(r.author)}</a>`
										: escHtml(r.author)
								}</h4>
								${r.author_meta ? `<span class="review-meta">${escHtml(r.author_meta)}</span>` : ""}
							</div>
						</div>
						<i class="fa-brands fa-google review-g-icon" aria-hidden="true"></i>
					</div>
					<div class="review-rating-row">
						<span class="review-stars" aria-label="${Number(r.rating) || 5} de 5 estrellas">${stars}</span>
						<span class="review-date">${escHtml(r.relative_date || "")}</span>
					</div>
					<p class="review-comment">“${escHtml(r.comment)}”</p>
				</article>`;
			})
			.join("");
	}

	loadGoogleReviews(true);
	// Sincronización periódica con la tabla alimentada por el servicio de scraper
	setInterval(() => {
		if (document.visibilityState === "visible") {
			loadGoogleReviews(false);
		}
	}, 5 * 60 * 1000);
});
