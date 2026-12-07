/**
 * `muestralo-api-utils`: la casa de los **plugins DER transversales** de Muéstralo.
 *
 * QUÉ es: los plugins de DER que usan **más de una** app y son **igual en todas** (el canal de WhatsApp, y lo que
 * venga). Cada plugin declara su definición (tipos + JSON) y expone sus controllers.
 *
 * DÓNDE vive: `Jeff-Aporta/muestralo-api-utils` (repo **público**, para que lo consuman sin fricción tanto las apps
 * privadas como las públicas), y como **submódulo** del meta repo (`muestralo-full`, en `base/muestralo-api-utils`).
 *
 * CÓMO se consume: por CDN con el **SHA quemado** (nunca `latest`), por `git+https` con SHA, o como submódulo.
 * Ver el `README.md` de este repo.
 *
 * Lo que NO entra aquí: la lógica de negocio de una app concreta (eso va en su API privada, `root/extension.ts`).
 */
export * from "./plugins/whatsapp/index.ts";
export { crearWhatsapp } from "./plugins/whatsapp/server.ts";
export * from "./plugins/clientes/index.ts";
export { clientesServer, crearClientes } from "./plugins/clientes/server.ts";
export type { EntidadJson, PluginJson } from "./plugins/schemas.ts";
export * from "./plugins/vista-admin-agentes/schemas.ts";
export {
  ACCION_ADMIN_AGENTES,
  contextoAdminAgentes,
  fuenteHttp,
  leerAdmin,
  montarAdminAgentes,
  PLANTILLA_ADMIN_AGENTES,
  politicaAdminAgentes,
  politicasAdminAgentes,
  requisitoAdminAgentes,
  rutaAdminJson,
  varsAdminAgentes,
  VISTA_ADMIN_AGENTES,
  vistaAdminAgentes,
} from "./plugins/vista-admin-agentes/server.ts";
