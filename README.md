# YML Digital Solutions

Sitio web comercial estático y bilingüe (inglés/español) de **YML Digital Solutions**, marca independiente de Yuriesky Méndez Lee. Presenta servicios digitales para pequeños negocios, proyectos reales y un formulario de contacto conectado a Formspark.

- Inglés: `https://ymlee0919.github.io/digital-solutions/`
- Español: `https://ymlee0919.github.io/digital-solutions/es/`

El sitio usa solo HTML5, CSS3 y JavaScript vanilla. No requiere build, `package.json`, frameworks ni backend propio.

## Estructura

```text
/
├── index.html                  # Landing EN (9 secciones)
├── privacy/
│   └── index.html              # Política de privacidad (EN)
├── confidentiality/
│   └── index.html              # Política de trabajo y confidencialidad (EN)
├── es/
│   ├── index.html              # Landing ES (misma estructura e IDs)
│   ├── privacidad/
│   │   └── index.html          # Política de privacidad (ES)
│   └── confidencialidad/
│       └── index.html          # Política de trabajo y confidencialidad (ES)
├── 404.html                    # Página no encontrada (enlaces absolutos a /digital-solutions/)
├── robots.txt                  # Allow + Sitemap absoluto
├── sitemap.xml                 # URLs EN/ES con alternates hreflang y lastmod
├── public/
│   ├── css/                    # tokens, base, layout, components, responsive
│   ├── js/main.js              # nav móvil, año de copyright, formulario y preselección
│   ├── fonts/                  # Manrope variable 200–800 (.woff2) y licencia OFL
│   └── imgs/                   # favicon, hero, retrato, og-ymlee.jpg y projects/
├── docs/                       # Especificación, plan, progreso y fuentes Markdown de privacidad/
├── static-web-server.exe       # Servidor estático opcional para vista previa local
├── server-config.toml          # Configuración de ejemplo de static-web-server
└── README.md
```

Los HTML usan rutas relativas (`public/...` desde `index.html`; `../public/...` desde `es/index.html`). Solo `404.html` usa rutas absolutas `/digital-solutions/...`, porque GitHub Pages puede servirla desde cualquier profundidad.

## Vista previa local

Desde la raíz del repositorio:

```powershell
.\static-web-server.exe --root . --port 8080
```

- `http://localhost:8080/` → página en inglés.
- `http://localhost:8080/es/` → página en español.
- `http://localhost:8080/privacy/` y `http://localhost:8080/confidentiality/` → políticas legales en inglés.
- `http://localhost:8080/es/privacidad/` y `http://localhost:8080/es/confidencialidad/` → políticas legales en español.
- `http://localhost:8080/404.html` → página 404.

### Simular la subruta de GitHub Pages (`/digital-solutions/`)

```powershell
$preview = Join-Path $env:TEMP 'ymlee-digital-solutions-preview'
New-Item -ItemType Directory -Force -Path $preview | Out-Null
if (Test-Path "$preview\digital-solutions") { Remove-Item "$preview\digital-solutions" -Force }
New-Item -ItemType Junction -Path "$preview\digital-solutions" -Target (Get-Location)
Copy-Item .\404.html $preview -Force
.\static-web-server.exe --root $preview --port 8080 --page404 404.html
```

Abrir `http://localhost:8080/digital-solutions/` y `http://localhost:8080/digital-solutions/es/`. Una ruta inexistente bajo `/digital-solutions/`, por ejemplo `/digital-solutions/no-existe/`, devuelve la página 404.

## Configuración

### URLs, SEO y redes sociales

Las URLs canónicas están fijadas a la publicación de GitHub Pages (`https://ymlee0919.github.io/digital-solutions/` y `/es/`; las páginas legales usan `/privacy/`, `/confidentiality/`, `/es/privacidad/` y `/es/confidencialidad/`). Si cambia el dominio, el nombre del repositorio o la ruta de publicación, actualizar en todos los HTML:

- `canonical`, `alternate hreflang` (`en`, `es`, `x-default`) y `og:url`.
- `og:image` y `twitter:image` (URL absoluta de `public/imgs/og-ymlee.jpg`).

Y además:

- `sitemap.xml`: `<loc>`, enlaces `xhtml:link` y `lastmod`.
- `robots.txt`: línea `Sitemap`.
- `404.html`: enlaces absolutos `/digital-solutions/...`.
- `README.md`: URLs de esta documentación.

Cada página tiene `title`, `meta description`, Open Graph y Twitter Card (`summary`) propios y localizados. La imagen social es `public/imgs/og-ymlee.jpg` (JPEG 500×500), usada tal cual con `og:image:alt` y `twitter:image:alt` localizados.

### Formulario de contacto

- Proveedor: Formspark. El endpoint público está en el atributo `action` del `<form>` en `index.html` y `es/index.html`:
  `https://submit-form.com/GfgqjiC99`.
- Es la única fuente de verdad: si `action` está vacío, `public/js/main.js` desactiva el fieldset y el botón e impide envíos, sin mostrar éxito simulado. No hay claves privadas en el cliente.
- Con endpoint activo, el JS añade validación accesible, estado de carga, envío con `fetch` (`FormData` + `Accept: application/json`), éxito solo tras confirmación del proveedor, error con datos conservados, timeout de 15 s y prevención de doble envío. Sin JavaScript, el envío nativo HTML a Formspark funciona como fallback.
- Cambiar de proveedor implica actualizar `action`, el comportamiento/aceptación de respuesta en `main.js` si difiere, y la Política de privacidad (`/privacy/` y `/es/privacidad/`) junto con su fuente en `docs/privacy/`; después probar un envío real y revisar la bandeja y las notificaciones del proveedor.

### Contacto directo y políticas legales

- Email: `ymlee0919@gmail.com` (enlaces `mailto:` en Contact, en las políticas legales y en el footer).
- WhatsApp: `+53 5488 1372` → `https://wa.me/5354881372` (pestaña nueva con `rel="noopener noreferrer"` y aviso accesible).
- Política de privacidad: `/privacy/` (EN) y `/es/privacidad/` (ES), enlazada desde el footer y junto al formulario. Vigencia: 29 de diciembre de 2026. Identifica a Formspark / Trampoline Software SRL (Bélgica) como proveedor, el almacenamiento en el EEE (Irlanda y Alemania), enlace a su política, conservación y eliminación de envíos en Formspark en un plazo máximo de 12 meses, y el tratamiento de datos por cuenta de clientes.
- Política de trabajo y confidencialidad: `/confidentiality/` (EN) y `/es/confidencialidad/` (ES), enlazada desde el footer, desde el índice de cada política y desde el apartado 6 de la Política de privacidad.
- Las cuatro páginas legales son HTML estático generado a partir de los documentos Markdown de `docs/privacy/` (sin paso de build en el repositorio). Si cambia el proveedor, los datos tratados, los plazos o las prácticas de trabajo, actualizar primero esos documentos y después las páginas HTML correspondientes.

### Imágenes y fuentes

- Conservar los originales de `public/imgs/` como fuente. Los derivados WebP se usan con `<picture>`, fallback JPG, `srcset`/`sizes` y dimensiones explícitas.
- El hero (`hero-736.webp`, 736×736) no lleva `loading="lazy"`, usa `fetchpriority="high"`; el resto de imágenes usan `loading="lazy"` y `decoding="async"`.
- `og-ymlee.jpg` es la imagen social (500×500). No se generó ningún derivado adicional.
- Fuentes autoalojadas en `public/fonts/`: Manrope variable 200–800 (.woff2) y licencia `OFL-Manrope.txt`.
- Los archivos `dm-serif-display-latin-400.woff2` y `OFL-DMSerifDisplay.txt` fueron retirados del repositorio cuando se modernizó la dirección visual (solo Manrope para todo el sitio).
- El favicon es el PNG existente en `public/imgs/favicon.png`.

## Despliegue en GitHub Pages

1. Publicar el contenido de la raíz del repositorio en GitHub Pages (rama principal, carpeta raíz `/`). No hay paso de build ni Actions necesarias.
2. El repositorio debe llamarse `digital-solutions` para que la ruta publicada sea `https://ymlee0919.github.io/digital-solutions/`. Las URLs canónicas, `sitemap.xml`, `robots.txt` y `og-*` ya apuntan a esa ruta.
3. `404.html` se usa automáticamente como página de error para rutas inexistentes del proyecto.
4. Si se configura un dominio propio o cambia la ruta, seguir la lista de actualización de la sección anterior antes de publicar.
5. `robots.txt` se mantiene en el repositorio con la línea `Sitemap` correcta. Limitación de GitHub Pages: los rastreadores solo leen `robots.txt` en la raíz del dominio, no en la subruta del proyecto; para indexación conviene enviar `sitemap.xml` en Google Search Console. No es un bloqueante.

## Verificación y seguimiento

Comprobaciones realizadas el 2026-12-26 sirviendo el sitio bajo `/digital-solutions/`:

- 353 comprobaciones estáticas: metadatos, canonical/hreflang/enlaces sociales, HTML semántico, anclas, imágenes, formulario, robots y sitemap.
- 13 anchos por página (320–1920 px, incluidos 640/720 como equivalencia de zoom 200 %): sin desbordamiento horizontal, errores de consola, peticiones fallidas ni recursos externos.
- Axe-core: 0 violaciones en EN/ES (360, 768 y 1440 px), 404 y estados de error del formulario.
- Teclado: orden de tabulación completo (34 elementos en EN/ES, 6 en 404), foco visible, skip link, nav móvil con y sin JS, Escape y `prefers-reduced-motion`.
- Formulario: validación, carga, éxito y error verificados en ambos idiomas con endpoint simulado; no se realizaron envíos reales a Formspark durante esta QA.
- Lighthouse (EN/ES, móvil y escritorio, ejecuciones aisladas): 100 en rendimiento, accesibilidad, buenas prácticas y SEO.
- Enlaces externos comprobados: Black Eagle Removal, Livan Ricardo, política de privacidad de Formspark y `wa.me` respondieron HTTP 200.

Seguimiento pendiente del propietario (no bloquea la publicación técnica):

- Confirmar la recepción del correo del envío real de prueba en `ymlee0919@gmail.com`, comprobar que las notificaciones de Formspark están activas y eliminar el envío de prueba desde su panel.
- FotoStudio y Pekelín no tienen URL pública verificada; no se enlazan.
- Opcional: sustituir `og-ymlee.jpg` (500×500) por una imagen 1200×630 si se desea una vista previa social más grande.

## Licencias

- Fuentes: SIL Open Font License 1.1; texto completo en `public/fonts/OFL-Manrope.txt`.
- Imágenes y marca: activos del propietario del proyecto (YML Digital Solutions / Yuriesky Méndez Lee).
