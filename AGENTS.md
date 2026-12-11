---
title: AGENTS.md — cerebro de agentes para muestralo-api-utils
tags: [muestralo-api-utils, agents]
aliases: [AGENTS, agents]
---

# AGENTS.md — cerebro de agentes para `muestralo-api-utils`

> **Lee este archivo ANTES de tocar nada.** Es la casa de los **plugins DER transversales** de Muéstralo: los que
> usan **más de una** app y son **igual en todas**.
>
> El plan que manda: `muestralo-full/agents/specs/PLAN-REORGANIZACION.md` (si algo de aquí choca con él, gana él).

## 1. Qué es este repo

| | |
|---|---|
| **Qué** | Los plugins DER transversales: el canal de WhatsApp y lo que venga. Cada plugin declara su definición y expone sus controllers. |
| **Para quién** | Las APIs de cada app (`muestralo-<prefijo>-api`), públicas y privadas, y el meta repo `muestralo-full` (como submódulo `base/muestralo-api-utils`). |
| **Dónde** | `D:/VPS/transversales/muestralo-full/base/muestralo-api-utils` (PC) · `/root/work/transversales/muestralo-api-utils` (VPS). |
| **Visibilidad** | **Público** (se consume por CDN). Por eso: **sin secretos y sin datos de clientes**. |

## 2. Las reglas que no se rompen

1. **Transversal o nada**: entra aquí lo que usan **más de una** app y es **igual en todas**. Lo que usa una sola app
   vive en esa app (`muestralo-<prefijo>-api/root/`).
2. **Nada de negocio de una app concreta**: ni nombres de apps, ni precios, ni catálogos, ni contratos. Ni siquiera
   como «ejemplo» sin marcar.
3. **Cero secretos**: esto es público. Ni tokens, ni llaves, ni números de teléfono reales, ni `.env` con secretos.
4. **El pin va quemado**: lo que se consume es un **SHA de 40 hexadecimales** publicado, nunca una rama ni un SHA
   corto. El consumidor sube su pin en el mismo commit en que sube el suyo.
5. **El plugin no toca la base por su cuenta**: todo pasa por los **controllers de DER**.
6. **El gate en verde**: `deno task check`, `deno lint`, `deno task check:tipado` y `deno task test` antes de commitear. Si una
   prueba se rompe por un refactor, se **borra** la obsoleta y se siembran las pruebas mínimas del encargo; si el fallo
   es real, se arregla el **código**, no la prueba. Nunca se desactiva ni se salta una prueba.
7. **Nada de commit con co-autores** (ni `Co-Authored-By:`). Y nada de `gh repo delete`: un repo que caduca se
   **aparta** (`zz-vacio-*`, privado).
8. **No se borra trabajo**: lo que se descarta, se archiva y se anota.
9. **Tipado fuerte** (estándar `TIPADO-FUERTE.md`): los tipos viven **solo** en `schemas.ts` (la lógica hace
   `import type`); Zod + `z.infer` para todo tipo complejo; lo que sale de la base, de la red o del usuario se
   **valida con Zod** en la frontera; nada de `any`, `as any`, `as unknown`, `as never` ni casts; nada de `return await`;
   una sentencia por línea. Lo vigila `deno task check:tipado`.

## 3. Cómo se trabaja aquí

```bash
deno task check        # tipos (strict + noUncheckedIndexedAccess)
deno task lint         # estilo (no-explicit-any, ban-ts-comment, no-non-null-assertion)
deno task check:tipado # el detector del estándar de tipado
deno task test         # pruebas
deno task test:all     # el gate completo
```

Un plugin nuevo se añade en `plugins/<nombre>/` con sus cuatro ficheros (`index.ts`, `schemas.ts`, `server.ts`,
`README.md`) y su entrada en `plugins/README.md` y en este índice.

## 4. El índice maestro (todos los `.md` de este repo)

<!-- INICIO ÍNDICE GENERADO POR migrar-agents.mjs -->
## Herramientas y scripts

- [README](agents/README.md) — Carpeta de agentes del repo: aqui viven las specs, los runbooks, las skills y los scripts de los procedimientos repetibles. Hoy solo tiene este README de arranque.

## Subproyectos

- [README](plugins/README.md) — El contrato de un plugin DER transversal: qué es, cómo se declara, cómo se monta y qué no puede traer.
- [README](plugins/clientes/README.md) — Qué guarda y qué garantiza el plugin transversal de clientes: clientes, contactos y contextos por cliente.
- [README](plugins/vista-admin-agentes/README.md) — La vista protegida del agente administrador de una app y su endpoint de datos, con politica de roles global y por app, validacion Zod y rechazo de datos de otra app.
- [README](plugins/whatsapp/README.md) — El plugin DER que guarda lo que pasa por la Cloud API de Meta: apps, números, contactos, conversaciones, mensajes y eventos. Es transversal: lo monta cualquier API que hable con WhatsApp.

## Documentación

- [README](README.md) — La casa de los plugins DER que usa más de una app y es igual en todas: el canal de WhatsApp y lo que venga. Repo público, consumible por CDN en Deno.

## Excepciones

- `scripts/` no se mueve: scripts/ es codigo del producto (el detector de tipado fuerte y sus schemas): lo invocan las tareas de deno.json (check:tipado) y su ruta es contrato con el gate. No son scripts de agentes.

<!-- FIN ÍNDICE GENERADO POR migrar-agents.mjs -->

## 5. La filosofía del repo (qué es y qué no)

- **Es**: una librería de plugins, pública, con pin fijo y gate en verde.
- **No es**: la base del backend (eso es `Jeff-Aporta/muestralo-api`) ni las utilidades de envío de WhatsApp (eso es
  `Jeff-Aporta/whatsapp-bot`).
