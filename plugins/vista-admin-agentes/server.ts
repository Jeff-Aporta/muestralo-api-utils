/**
 * Vista admin-agentes (lado servidor): el componente que cualquier API sobre DER monta en UNA línea para servir el
 * panel del agente administrador de una app, protegido.
 *
 * QUÉ GARANTIZA (lo observable):
 * - `GET /views/admin-agentes?app=<app>`: sin sesión → 401 con la página de login (o 302 a `login`); con sesión, entra
 *   el que tenga un rol GLOBAL `root` o el rol `admn_main` EN ESA APP (403 si no). Renderiza la plantilla de
 *   iswc-views (fijada por SHA) con `app_nombre`, `app_id`, `api_base` y `titulo`.
 * - `GET <basePath>/admin.json?app=<app>`: la MISMA política (401/403); responde el JSON de ESA app validado con Zod
 *   (contrato de `iswc-views/views/schemas.ts`) y SIN la lista de los demás administradores (`apps` se descarta).
 *   Si la fuente no responde o devuelve otra forma: 502/503 con el motivo, nunca datos a medias ni de otra app.
 *
 * ```ts
 * const admin = montarAdminAgentes({ db, enriquecer: (s) => roles["conRoles"](s), fuente: fuenteHttp("http://127.0.0.1:4399") });
 * createRouter(ctrls, { basePath: "/api", plugins: [auth, roles, admin.vistas], routes: [admin.ruta] });
 * ```
 */
import type { SessionInfo } from "@Jeff-Aporta/DER/src/00-common/schemas.ts";
import type { Database } from "@Jeff-Aporta/DER/src/02-controllers/server/database.ts";
import { createServer } from "@Jeff-Aporta/DER/src/02-controllers/server/plugin.ts";
import type {
  ExtraRoute,
  ExtraRouteInput,
  ServerCtx,
  ServerPlugin,
} from "@Jeff-Aporta/DER/src/02-controllers/server/schemas.ts";
import { politicaPorRoles } from "@Jeff-Aporta/DER/src/03-plugins/02-identidad/id-roles/roles.ts";
import type { PoliticaRoles } from "@Jeff-Aporta/DER/src/03-plugins/02-identidad/id-roles/schemas.ts";
import { vistasServer } from "@Jeff-Aporta/DER/src/03-plugins/01-sistema/sis-vistas/server.ts";
import type {
  VarsTemplate,
  VistaCtx,
  VistaDef,
} from "@Jeff-Aporta/DER/src/03-plugins/01-sistema/sis-vistas/schemas.ts";
import {
  type AdminAgentesConfig,
  type AdminAgentesOpciones,
  type AdminJson,
  type FetchFuente,
  type FuenteAdminAgentes,
  type LecturaAdmin,
  type TemplateAdminAgentes,
  type VarsAdminAgentes,
  ZAdminAgentesConfig,
  ZAdminJsonFuente,
  ZVarsAdminAgentes,
} from "./schemas.ts";

export * from "./schemas.ts";

/** La plantilla de iswc-views fijada por SHA (la vista admin-agentes). */
export const PLANTILLA_ADMIN_AGENTES: TemplateAdminAgentes = {
  url:
    "https://cdn.jsdelivr.net/gh/Jeff-Aporta/iswc-views@a3d444bebc5333247191dacbff603db021b2c03e/views/admin-agentes.template.html",
  sha: "a3d444bebc5333247191dacbff603db021b2c03e",
};

/** Nombre por defecto de la vista. */
export const VISTA_ADMIN_AGENTES = "admin-agentes";

/** La política: rol global (por defecto `root`) O rol en la app pedida (por defecto `admn_main`). */
export function politicaAdminAgentes(cfg: AdminAgentesConfig = {}): PoliticaRoles {
  return politicaPorRoles({ globales: cfg.rolesGlobales ?? ["root"], app: cfg.rolesApp ?? ["admn_main"] });
}

/**
 * Fuente HTTP: `GET <base>/admin.json?app=<app>` (el monitor de la cola 4399 o cualquier servicio con el mismo
 * contrato). `token`, si se da, va como `Authorization: Bearer`.
 */
export function fuenteHttp(
  base: string,
  o: { token?: string | undefined; fetch?: FetchFuente | undefined } = {},
): FuenteAdminAgentes {
  const pedir: FetchFuente = o.fetch ?? ((url: string, init?: RequestInit) => fetch(url, init));
  const raiz = base.replace(/\/+$/, "");
  return async (app: string): Promise<unknown> => {
    const headers: Record<string, string> = { accept: "application/json" };
    if (o.token) headers["authorization"] = `Bearer ${o.token}`;
    const r = await pedir(`${raiz}/admin.json?app=${encodeURIComponent(app)}`, {
      headers,
      signal: AbortSignal.timeout(15_000),
    });
    if (!r.ok) throw new Error(`la fuente respondió ${r.status}`);
    return r.json();
  };
}

/** Lee y valida los datos de UNA app; descarta `apps` y rechaza los de otra app. */
export async function leerAdmin(fuente: FuenteAdminAgentes | null, app: string): Promise<LecturaAdmin> {
  if (!fuente) return { ok: false, status: 503, error: "La fuente de datos del administrador no está configurada" };
  let crudo: unknown;
  try {
    crudo = await fuente(app); // el await va dentro del try: un rechazo de la fuente es un 502, no un 500
  } catch (e) {
    return { ok: false, status: 502, error: `La fuente no respondió: ${e instanceof Error ? e.message : String(e)}` };
  }
  const v = ZAdminJsonFuente.safeParse(crudo);
  if (!v.success) {
    return { ok: false, status: 502, error: "La fuente devolvió una forma distinta del contrato admin.json" };
  }
  const { apps: _descartada, ...datos } = v.data;
  const propios: AdminJson = { ...datos, items: datos.items.filter((x) => !x.app || x.app === datos.app) };
  if (propios.app !== app) {
    return { ok: false, status: 502, error: `La fuente devolvió datos de otra app (${propios.app})` };
  }
  return { ok: true, datos: propios };
}

/** Respuesta JSON sin caché. */
function json(status: number, cuerpo: unknown): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

/** La ruta `GET admin.json?app=<app>` con la misma política que la vista. */
export function rutaAdminJson(o: AdminAgentesOpciones): ExtraRoute {
  const cfg = ZAdminAgentesConfig.parse(pick(o));
  const politica = politicaAdminAgentes(cfg);
  return {
    method: "GET",
    path: "admin.json",
    async handler(input: ExtraRouteInput, ctx: ServerCtx): Promise<Response> {
      const base: SessionInfo | null = ctx.session ?? null;
      if (!base) return json(401, { error: "Requiere autenticación" });
      const app = input.query.get("app") ?? "";
      if (!app) return json(400, { error: "Falta ?app=" });
      const sesion = await o.enriquecer(base);
      if (!politica(sesion, app)) {
        return json(403, { error: "No tienes permiso para ver el administrador de esta app" });
      }
      const r = await leerAdmin(o.fuente, app);
      if (!r.ok) return json(r.status, { error: r.error });
      return json(200, r.datos);
    },
  };
}

/** Las variables de la plantilla para una app (validadas con Zod: una vacía es un fallo de la app). */
export function varsAdminAgentes(o: AdminAgentesOpciones, app: string): VarsAdminAgentes {
  const nombre = o.nombreDeApp ? o.nombreDeApp(app) : app;
  return ZVarsAdminAgentes.parse({
    app_nombre: nombre,
    app_id: app,
    api_base: o.apiBase ?? "/api",
    titulo: `Administrador de ${nombre}`,
  });
}

/** La definición de la vista protegida (para registrarla en un `sis-vistas` que ya tenga la app). */
export function vistaAdminAgentes(o: AdminAgentesOpciones): VistaDef {
  const cfg = ZAdminAgentesConfig.parse(pick(o));
  return {
    nombre: cfg.nombre ?? VISTA_ADMIN_AGENTES,
    template: cfg.template ?? PLANTILLA_ADMIN_AGENTES,
    acceso: "protegido",
    politica: politicaAdminAgentes(cfg),
    vars: (ctx: VistaCtx): VarsTemplate => varsAdminAgentes(o, ctx.app ?? ""),
  };
}

/**
 * EN UNA LÍNEA: el plugin `sis-vistas` con la vista registrada + la ruta del EP de datos. La app añade
 * `admin.vistas` a sus plugins y `admin.ruta` a sus rutas.
 */
export function montarAdminAgentes(
  o: AdminAgentesOpciones & { db: Database },
): { vistas: ServerPlugin; ruta: ExtraRoute } {
  const cfg = ZAdminAgentesConfig.parse(pick(o));
  const vistas = createServer(vistasServer, {
    db: o.db,
    cfg: {
      ...(cfg.login ? { login: cfg.login } : {}),
      loginEndpoint: cfg.loginEndpoint ?? `${o.apiBase ?? "/api"}/usuarios/login`,
    },
    services: {
      enriquecer: o.enriquecer,
      vistas: [vistaAdminAgentes(o)],
      ...(o.fetchTemplate ? { fetch: o.fetchTemplate } : {}),
    },
  });
  return { vistas, ruta: rutaAdminJson(o) };
}

/** Lo JSON de las opciones (sin las funciones), para validarlo con Zod. */
function pick(o: AdminAgentesOpciones): AdminAgentesConfig {
  const salida: AdminAgentesConfig = {};
  if (o.template) salida.template = o.template;
  if (o.apiBase) salida.apiBase = o.apiBase;
  if (o.nombre) salida.nombre = o.nombre;
  if (o.rolesGlobales) salida.rolesGlobales = o.rolesGlobales;
  if (o.rolesApp) salida.rolesApp = o.rolesApp;
  if (o.login) salida.login = o.login;
  if (o.loginEndpoint) salida.loginEndpoint = o.loginEndpoint;
  return salida;
}
