# Supertec LiteWeb 🚀

Versión web optimizada y estática del sitio oficial de **Supertec Mendoza** (reparación técnica, tecnología y gaming).
Preparado como paquete final para despliegue en hosting compartido (cPanel / Apache / LiteSpeed), servidores dedicados o plataformas estáticas (Vercel, Netlify, Cloudflare Pages).

---

## 📁 Estructura del Proyecto

```text
liteweb/
├── index.html                  # Landing page principal (Hero, Servicios, Ventas, FAQs, Horarios, Contacto)
├── login.html                  # Pantalla de acceso al Panel de Administración
├── admindashboard.html         # Panel de gestión (Productos, Ventas Local, Servicios, Horarios, Configuración)
├── .htaccess                   # Reglas de Apache (HTTPS forzado, compresión Gzip, caché de navegador, proxy API)
├── robots.txt                  # Directivas de indexación y enlace al sitemap
├── sitemap.xml                 # Mapa del sitio optimizado con metadatos de video y geolocalización
├── google930f7f477d5e72d3.html # Verificación de Google Search Console
├── googlee1b640584c994783.html # Verificación alternativa de Search Console
├── assets/
│   ├── css/
│   │   ├── styles.css          # Estilos globales y diseño visual moderno
│   │   └── responsive.css      # Adaptabilidad responsive para tablets y móviles
│   ├── fonts/
│   │   └── SuperTecFont.ttf    # Tipografía personalizada corporativa
│   ├── img/                    # Fotografías del local, logos de marcas, banners y catálogo
│   ├── js/
│   │   ├── admin.js            # Lógica del panel de administración y cambio de pestañas
│   │   ├── api.js              # Cliente de conexión fetch con la API backend en Vercel
│   │   ├── background.js       # Fondos dinámicos según el scroll, marquesinas y menú móvil
│   │   ├── demoproductos.js    # Carga y renderizado dinámico de productos, ventas y servicios (con fallback)
│   │   ├── hours.js            # Renderizado de grilla y estado en tiempo real (Abierto/Cerrado) con fallback
│   │   ├── easteregg.js        # Minijuego interactivo en el logo del pie de página
│   │   └── version_control.js  # Control de versiones del cliente y limpieza de caché automática
│   └── json/
│       └── productos.json      # Catálogo base local de respaldo (fallback)
└── README.md                   # Este documento de especificación y despliegue
```

---

## ⚙️ Conexión con el Backend

La configuración del backend central se encuentra centralizada en:
`assets/js/api.js`

```javascript
export const API_BASE_URL = "https://supertec-web.vercel.app/api";
export const API_URL = "https://supertec-web.vercel.app";
```

Si se cambia el dominio del backend o se utiliza un entorno local, solo es necesario actualizar esas dos variables en `assets/js/api.js`.

---

## 🌐 Despliegue

### Opción 1: Hosting Apache / cPanel / Hostinger / DonWeb
1. Subir todos los archivos y carpetas a la raíz pública (`public_html` o `www`).
2. Asegurarse de que el archivo oculto `.htaccess` haya sido transferido correctamente.
3. El archivo `.htaccess` ya incluye:
   - Forzado automático de HTTPS.
   - Redirección limpia de `/index.html` a `/`.
   - Compresión Gzip para alto rendimiento.
   - Políticas de caché de navegador (imágenes 1 año, CSS/JS 1 mes).
   - Cabeceras de seguridad (`X-Frame-Options`, `X-Content-Type-Options`, `X-XSS-Protection`).
   - Redirección de llamadas `/api/*` al backend en Vercel.

### Opción 2: Vercel / Netlify / Cloudflare Pages
- Simplemente seleccionar la carpeta `liteweb` como directorio raíz de publicación (Publish Directory).
- No requiere paso de compilación (`build command: none`).

---

## 🔐 Panel de Administración

- URL de acceso: `/login.html`
- Una vez autenticado, redirige automáticamente a: `/admindashboard.html`
- **Pestañas disponibles**:
  1. **Productos**: Catálogo general con nombre, imagen, descripción, precio, categoría y stock.
  2. **Ventas Local**: Artículos exclusivos disponibles en el local físico.
  3. **Servicios**: Servicios técnicos con o sin precio base.
  4. **Horarios**: Edición de días y franjas horarias de atención al público.
  5. **Configuración**: Exportación/importación en formato JSON y restauración de datos.

---

## 🍀 Resiliencia y Fallbacks Offline
El sitio incluye sistemas de contingencia automáticos:
- Si el backend en Vercel experimenta cortes o latencia, `demoproductos.js` carga automáticamente el catálogo local `assets/json/productos.json`.
- `hours.js` dispone de una tabla de horarios predeterminada para asegurar que el cliente siempre visualice la información correcta de apertura y cierre.
