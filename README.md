---
title: "muestralo-api-utils — los plugins DER transversales de Muéstralo"
description: "La casa de los plugins DER que usa más de una app y es igual en todas: el canal de WhatsApp y lo que venga. Repo público, consumible por CDN en Deno."
tags: [muestralo-api-utils, plugins, der, transversal, cdn]
aliases: [README, readme]
---

# `muestralo-api-utils`

> La casa de los **plugins DER transversales** de Muéstralo: los que usan **más de una** app y son **igual en todas**.
> Repo **público**, sin secretos y sin datos de apps, para que lo consuman sin fricción tanto las apps privadas
> (`muestralo-<prefijo>-api`) como las públicas.

En el meta repo (`Jeff-Aporta/muestralo-full`) es el **submódulo** `base/muestralo-api-utils`, con el **pin fijo**
(SHA completo) en `.gitmodules`.

## 1. Qué hay aquí

| Pieza | Qué es |
|---|---|
| `plugins/whatsapp/` | El **plugin DER del canal de WhatsApp**: las entidades (apps, números, contactos, conversaciones, mensajes, eventos), sus verbos y sus rutas. El que monta la API de cualquier app que hable con la Cloud API de Meta. |

Cada plugin es **autónomo**: declara su definición (tipos + JSON), expone sus controllers y **no sabe nada de ninguna
app concreta**. El que manda los mensajes (el `Enviador`) lo inyecta quien lo monta.

## 2. Cómo se consume

**1. Por CDN, con el SHA quemado** (nunca `latest`): es la forma que usa el resto del ecosistema.

```ts
// deno.json del repo que lo consume
{
  "imports": {
    "@jeff-aporta/muestralo-api-utils/": "https://cdn.jsdelivr.net/gh/Jeff-Aporta/muestralo-api-utils@<SHA-40>/",
    "@Jeff-Aporta/DER/": "https://cdn.jsdelivr.net/gh/Jeff-Aporta/DER@<SHA-40>/"
  }
}
```

```ts
import { whatsappPlugin } from "@jeff-aporta/muestralo-api-utils/plugins/whatsapp/index.ts";
```

**2. Por `git+https`, con el SHA** (para Deno, sin CDN):

```json
"@jeff-aporta/muestralo-api-utils": "git+https://github.com/Jeff-Aporta/muestralo-api-utils.git#<SHA-40>"
```

**3. Como submódulo** (el meta repo lo hace así, con el pin en `.gitmodules`):

```bash
git submodule add https://github.com/Jeff-Aporta/muestralo-api-utils.git base/muestralo-api-utils
```

> **El pin es siempre un commit publicado**: 40 hexadecimales, nunca una rama, nunca un SHA corto. Cuando el repo
> avanza, el consumidor sube su pin **en el mismo commit** en que sube el suyo.

## 3. Montar un plugin

```ts
import { sqliteDatabase } from "@Jeff-Aporta/DER/src/02-controllers/server/sqlite.ts";
import { crearWhatsapp } from "@jeff-aporta/muestralo-api-utils/plugins/whatsapp/server.ts";

const db = sqliteDatabase("datos/whatsapp.sqlite");
const wa = crearWhatsapp({
  db,
  cfg: {
    apps: [{ slug: "miapp", nombre: "Mi app", perfil: "dsh-chat-assistant" }],   // EJEMPLO
    numeros: [{ iphone: "1522115044307992", app: "miapp" }],                      // EJEMPLO
  },
});
await wa.seed();   // crea las tablas y deja creados los apps y los números de `cfg` (idempotente)
```

El detalle de cada plugin está en su `README.md` (el de WhatsApp: [`plugins/whatsapp/README.md`](plugins/whatsapp/README.md)).

## 4. Las reglas

1. **Transversal significa transversal**: entra aquí lo que usan **más de una** app y es **igual en todas**. Lo que
   usa una sola app vive en esa app.
2. **Nada de negocio de una app**: ni nombres de apps, ni precios, ni catálogos, ni contratos. Sin excepciones.
3. **Sin secretos y sin datos de clientes**: esto es público. Ni tokens, ni números de teléfono reales, ni `.env`.
4. **El pin se quema**: lo que se consume es un SHA publicado, no una rama.
5. **El gate en verde**: `deno task check`, `deno lint` y `deno task test` antes de commitear. Una prueba roja por un
   refactor se **borra** (la obsoleta) y se siembra la mínima del encargo; si el fallo es real, se arregla el código.

## 5. Lo que NO es este repo

- No es la base del backend: eso es [`Jeff-Aporta/muestralo-api`](https://github.com/Jeff-Aporta/muestralo-api)
  (también público, también por CDN). Aquí solo los **plugins transversales**.
- No son las utilidades de envío de WhatsApp (la Cloud API de Meta): eso es
  [`Jeff-Aporta/whatsapp-bot`](https://github.com/Jeff-Aporta/whatsapp-bot), el vendor de mensajería.

El plan que manda en todo esto: `muestralo-full/agents/specs/PLAN-REORGANIZACION.md`.
