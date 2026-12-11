---
title: "agents/ — lo de los agentes de muestralo-api-utils"
description: "Carpeta de agentes del repo: aqui viven las specs, los runbooks, las skills y los scripts de los procedimientos repetibles. Hoy solo tiene este README de arranque."
tags: [muestralo-api-utils, agents]
aliases: [agents]
---

# `agents/` — lo de los agentes de este repo

Por el estándar `agents/`, aquí viven las cosas **de los agentes**, nunca el código del producto:

| Carpeta | Qué va dentro | Estado |
| --- | --- | --- |
| `agents/specs/` | Qué hace el sistema (contrato, comportamiento, resultado esperado). | (vacía) |
| `agents/runbooks/` | Un `.md` por procedimiento repetible, con pasos, verificación y ruta PC/VPS. | (vacía) |
| `agents/skills/` | Skills (una por carpeta, con su `SKILL.md`). | (vacía) |
| `agents/scripts/` | Scripts de los procedimientos recurrentes. | (vacía) |
| `agents/herramientas/` | Utilidades que los agentes necesitan para sus tareas repetitivas. | (vacía) |

## Excepción

- `scripts/` **no se mueve**: es código del producto (el detector de tipado fuerte y sus `schemas`), lo invocan las
  tareas de `deno.json` (`check:tipado`) y su ruta es contrato con el gate. Está declarado en `.agents.json`.

## Por qué está vacía

El código de este repo son **plugins DER transversales** (`plugins/<nombre>/`): producto, no documentación de agentes.
Los `.md` del repo (`README.md` y los de cada plugin) son su documentación y están enlazados en el
[índice maestro](../AGENTS.md).

Cuando este repo tenga un procedimiento repetible (un runbook), una spec de comportamiento o un script de agente, se
crea aquí su carpeta y se enlaza en el índice.

## Regla

Ningún `.md` de este repo queda fuera del índice maestro del [`AGENTS.md`](../AGENTS.md): el gate
(`migrar-agents.mjs --verificar-indice`) falla si hay huérfanos.
