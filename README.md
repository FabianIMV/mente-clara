# mente clara

Un entrenador guiado de receptividad interior, en español, basado en las prácticas
fundacionales de observación del pensamiento, vacuidad mental y concentración
sensorial (Franz Bardon, *Iniciación al Hermetismo*).

No enseña teoría ni hace afirmaciones sobrenaturales. Es una herramienta de
práctica con auto-evaluación honesta: para que una intuición se note, primero
hay que aquietar el ruido mental.

Sitio estático de una sola página, mobile-first, sin backend, sin login y sin
tracking externo. Todo el progreso se guarda únicamente en el `localStorage`
del navegador del usuario.

## Módulos

- **A — Observar el pensamiento** (5 min): mirar pasar los pensamientos sin
  detenerlos, registrando cuántas veces uno "te atrapó".
- **B — El pre-pensamiento** (5 min): afinar la atención hacia el instante
  previo a que un pensamiento termine de formarse.
- **C — Vacuidad mental** (progresivo, desde 1 min +30 s por sesión): quietud
  sin observar ni pensar. La duración se recuerda y crece sesión a sesión.
- **D — Concentración en un sentido** (3 min): sostener una sola impresión
  sensorial (vista, oído, tacto/temperatura, olfato o gusto) y auto-calificar
  su vividez de 1 a 5.

Cada sesión cierra con un registro mínimo (fecha, módulo, dato/auto-nota) y
puede revisarse en la sección **Historial**, sin gamificación ni rachas.

## Estructura

```
index.html        página única
css/style.css      estilos (mobile-first)
js/main.js         lógica de módulos, temporizadores, localStorage
assets/            favicon e imagen Open Graph
```

Dependencias externas (vía CDN, sin scripts de analítica ni rastreo):
[GSAP](https://gsap.com/) para animaciones, [Lenis](https://lenis.darkroom.engineering/)
para scroll suave, y las tipografías Fraunces + Inter desde Google Fonts.
Se respeta `prefers-reduced-motion` en todo momento.

## Publicar en GitHub Pages

1. Sube este repositorio a GitHub (o usa el que ya tienes conectado).
2. En GitHub, ve a **Settings → Pages**.
3. En **Build and deployment**, elige **Deploy from a branch**.
4. Selecciona la rama `main` (o la rama por defecto) y la carpeta `/ (root)`.
5. Guarda. El sitio quedará disponible en `https://<usuario>.github.io/mente-clara/`
   en un par de minutos.

No hay paso de build: `index.html` está listo para servirse tal cual.

### Probar en local

Cualquier servidor estático sirve, por ejemplo:

```
python3 -m http.server 8000
```

y abrir `http://localhost:8000` en el navegador.

## Pendiente

Las URLs de las piezas hermanas "antes de pensar" y "señal o ruido" en el pie
de página están como placeholders (`href="#"` con `data-sibling`) hasta contar
con las URLs reales — buscar `TODO` en `index.html` para reemplazarlas.
