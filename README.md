# Proyectos independientes de Papelería Escolar

Esta carpeta contiene cuatro aplicaciones React independientes:

- `papeleria-solicitante`: registro, catálogo y envío de solicitudes.
- `papeleria-director`: revisión, aprobación y rechazo.
- `papeleria-cajero`: preparación y finalización de pedidos.
- `papeleria-notificacion`: aviso de recolección al solicitante.

## Flujo compartido local

Las apps comparten las solicitudes por una API local. Inicia primero el servidor desde esta carpeta:

```bash
npm run api
```

Déjalo abierto. En otras terminales inicia las apps que usarás:

```bash
cd papeleria-solicitante && npm run dev
```

```bash
cd papeleria-director && npm run dev -- --port 5173
```

```bash
cd papeleria-cajero && npm run dev -- --port 5175
```

Abre las direcciones mostradas por Vite. Las solicitudes se guardan en `data/solicitudes.json`; el director las ve al enviarse y el cajero las recibe al aprobarlas. Mantén los servidores de API y de cada app abiertos mientras trabajas.
