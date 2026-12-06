# vista-admin-agentes

Componente transversal: la vista protegida del agente administrador de UNA app (`GET /views/admin-agentes?app=<app>`,
plantilla de iswc-views fijada por SHA) y su EP de datos (`GET <basePath>/admin.json?app=<app>`).

- **Política**: rol global `root` O rol `admn_main` en la app pedida (configurable con `rolesGlobales` / `rolesApp`).
  Sin sesión 401 (página de login) · sin rol 403 · con rol 200.
- **Datos**: `fuente(app)` (p. ej. `fuenteHttp("http://127.0.0.1:4399")`, el monitor de la cola). La respuesta se valida
  con Zod (`ZAdminJson`, mismo contrato que `iswc-views/views/schemas.ts`), se descarta `apps` (nunca se listan otros
  administradores) y se rechazan datos de otra app (502). Sin fuente: 503.

```ts
const admin = montarAdminAgentes({ db, enriquecer: (s) => roles["conRoles"](s), fuente: fuenteHttp(url) });
createRouter(ctrls, { basePath: "/api", plugins: [auth, roles, admin.vistas], routes: [admin.ruta] });
```

Requiere identidad con sesión (Bearer o cookie `cfg.cookie`) y `id-roles` montados en el mismo router. El root inicial
y el catálogo de roles van en la config de la app que lo monta, nunca aquí.
