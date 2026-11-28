# Siempre Contigo (Angular 22)

Proyecto final de Técnicas de Programación Frontend. Aplicación web de apoyo diario para adultos mayores
(citas, medicamentos, recordatorios y lectura de voz), construida en Angular a partir del mockup HTML/CSS/JS
de la carpeta [`mockup/`](mockup/index.html) (se adjunta el original para comparar).

## Integrantes

- Heily Yohana Rios Ayala
- Maria Paz Puerta Acevedo


## Cómo ejecutarlo

Requisitos: Node.js LTS y Angular CLI (`npm install -g @angular/cli`).

```bash
npm install
ng serve -o      # http://localhost:4200
ng build         # compilación de producción en dist/
```

Para entrar: primero crea una cuenta en `/registro` (los usuarios se guardan en `localStorage`).

## Requisitos implementados

| Requisito | Dónde está |
| --- | --- |
| 4 menús con rutas propias (son 5, como el mockup) | `app.routes.ts`; menú en `componentes/menu`; vistas en `paginas/inicio`, `citas`, `medicamentos`, `recordatorios`, `voz` |
| Ruta 404 y enlace activo | `paginas/no-encontrada`; `routerLinkActive="activo"` en `componentes/menu/menu.html` |
| Navbar y footer reutilizables | `componentes/menu`, `componentes/barra-superior`, `componentes/pie` (dentro de `paginas/panel`) |
| Formulario de registro (Reactive Forms) | `paginas/registro`; guarda con `servicios/auth.ts` |
| Formulario de login + sesión + guard + cerrar sesión | `paginas/login`, `servicios/auth.ts`, `guards/sesion-guard.ts`, botón en el menú |
| Cookies (guardar, leer, eliminar) y banner | `servicios/cookies.ts`, `componentes/banner-cookies`; recordar correo (`login`) y tamaño de texto (`servicios/preferencias.ts`); "Gestionar cookies" en el pie |
| Geolocalización con mapa y manejo de errores | `servicios/geolocalizacion.ts`, `componentes/tarjeta-ubicacion` (tarjeta de Inicio, Leaflet) |
| Diseño responsive (menú hamburguesa) | `componentes/menu/menu.css`, `componentes/barra-superior`, `styles.css` |
| Drag and drop | `paginas/recordatorios` (Angular CDK; también botones como alternativa táctil/teclado) |
| Buenas prácticas | Servicios (`servicios/`), interfaces sin `any` (`modelos/`), lazy loading (`loadComponent`), variables CSS (`styles.css`), componentes pequeños, HTML semántico con `label`/`aria`, sin `console.log` |

## Notas

- Las sedes del mapa (`SEDES` en `servicios/geolocalizacion.ts`) son de ejemplo: cámbialas por las reales.
- El clima usa la API pública Open-Meteo (`servicios/clima.ts`).
