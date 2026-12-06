/**
 * Plugin de clientes (lado servidor): los verbos del DER de clientes.
 *
 * QUÉ GARANTIZA (lo observable):
 * - `registrar` es IDEMPOTENTE por contacto: si el contacto (app, canal, valor) ya es de un cliente, lo actualiza y
 *   devuelve ese mismo cliente; no crea otro.
 * - `porContacto` reconoce al cliente que escribe y NUNCA lo busca entre las de otra app.
 * - `ficha` devuelve al cliente con sus contactos y contextos (o `null`).
 * - `seed()` crea las tablas en el motor que sea.
 *
 * ```ts
 * const clientes = crearClientes({ db });
 * await clientes.seed();
 * const c = await clientes.registrar({ iapp: "tienda", nombre: "Ana", contacto: { canal: "wpp", valor: "573001234567" } });
 * ```
 */
import { Obj, ValidationError } from "@Jeff-Aporta/DER/src/00-common/base.ts";
import { createServer } from "@Jeff-Aporta/DER/src/02-controllers/server/plugin.ts";
import type {
  ExtraRouteInput,
  ServerPlugin,
  ServerPluginDef,
  ServerPluginRuntime,
} from "@Jeff-Aporta/DER/src/02-controllers/server/schemas.ts";
import { ahora, ctrl, fila, guardar, idNuevo, porPk, validado } from "@Jeff-Aporta/DER/src/03-plugins/common/tablas.ts";
import { clientesPlugin } from "./index.ts";
import {
  type CanalCliente,
  type Cliente,
  type ClienteInput,
  type ContactoCliente,
  type ContextoCliente,
  type ContextoInput,
  type FichaCliente,
  type VerbosClientes,
  ZClienteInput,
  ZContextoInput,
} from "./schemas.ts";

export * from "./index.ts";

/** El cliente de una app que tiene ese contacto (null si no hay). */
async function porContacto(
  plugin: ServerPlugin,
  iapp: string,
  canal: CanalCliente,
  valor: string,
): Promise<Cliente | null> {
  const contactos = (await ctrl(plugin, "contactos").query({ where: { canal, valor }, pageSize: 50 } as never)).map(
    fila,
  ) as ContactoCliente[];
  for (const c of contactos) {
    const cliente = await porPk<Cliente>(plugin, "clientes", { icliente: c.icliente });
    if (cliente && cliente.iapp === iapp) return cliente;
  }
  return null;
}

/** Alta (o actualización por contacto) de un cliente. */
async function registrar(plugin: ServerPlugin, input: ClienteInput): Promise<Cliente> {
  const d = validado<ClienteInput>(ZClienteInput, input);
  const previo = d.contacto ? await porContacto(plugin, d.iapp, d.contacto.canal, d.contacto.valor) : null;
  const icliente = previo?.icliente ?? idNuevo();
  const datos: Record<string, unknown> = {
    iapp: d.iapp,
    nombre: d.nombre,
    fhcre: previo?.fhcre ?? ahora(),
    fhult: ahora(),
    bactivo: previo?.bactivo ?? true,
  };
  for (const k of ["tdocumento", "documento", "jperfil", "jmapa"] as const) if (d[k] !== undefined) datos[k] = d[k];
  const cliente = await guardar<Cliente>(plugin, "clientes", { icliente }, datos);
  if (d.contacto && !previo) {
    await guardar<ContactoCliente>(plugin, "contactos", { icontacto: idNuevo() }, {
      icliente,
      canal: d.contacto.canal,
      valor: d.contacto.valor,
      bprincipal: true,
      bverificado: false,
      fhcre: ahora(),
    });
  }
  return cliente;
}

/** El cliente con sus contactos y contextos. */
async function ficha(plugin: ServerPlugin, icliente: string): Promise<FichaCliente | null> {
  const cliente = await porPk<Cliente>(plugin, "clientes", { icliente });
  if (!cliente) return null;
  const contactos = (await ctrl(plugin, "contactos").query({ where: { icliente }, pageSize: 200 } as never)).map(
    fila,
  ) as ContactoCliente[];
  const contextos =
    (await ctrl(plugin, "contextos").query({ where: { icliente }, orderBy: ["-fhcre"], pageSize: 200 } as never)).map(
      fila,
    ) as ContextoCliente[];
  return { cliente, contactos, contextos };
}

/** Anota un contexto (resumen, embedding, mapa o nota) de un cliente que existe. */
async function anotarContexto(plugin: ServerPlugin, input: ContextoInput): Promise<ContextoCliente> {
  const d = validado<ContextoInput>(ZContextoInput, input);
  if (!(await porPk<Cliente>(plugin, "clientes", { icliente: d.icliente }))) {
    throw new ValidationError(`El cliente "${d.icliente}" no existe`);
  }
  return await guardar<ContextoCliente>(plugin, "contextos", { icontexto: idNuevo() }, {
    icliente: d.icliente,
    tipo: d.tipo,
    texto: d.texto ?? null,
    jdatos: d.jdatos ?? null,
    modelo: d.modelo ?? null,
    fhcre: ahora(),
  });
}

/** JSON del server de clientes: `clientesPlugin` + handlers + verbos de servidor + seed. */
export const clientesServer: ServerPluginDef = Obj.insert(clientesPlugin, {
  entities: {
    contactos: { indexes: [{ columns: ["canal", "valor"], name: "ix_clientes_contactos_canal_valor" }] },
    contextos: { indexes: [{ columns: ["icliente", "tipo"], name: "ix_clientes_contextos_cliente" }] },
  },
  irregularPaths: {
    porContacto: {
      async handler(this: ServerPlugin, i: ExtraRouteInput): Promise<Cliente | null> {
        const iapp = i.query.get("iapp");
        const canal = i.query.get("canal");
        const valor = i.query.get("valor");
        if (!iapp || !canal || !valor) throw new ValidationError("Faltan `iapp`, `canal` o `valor`");
        return await porContacto(this, iapp, canal as CanalCliente, valor);
      },
    },
    ficha: {
      async handler(this: ServerPlugin, i: ExtraRouteInput): Promise<FichaCliente | null> {
        const icliente = i.query.get("icliente");
        if (!icliente) throw new ValidationError("Falta `icliente`");
        return await ficha(this, icliente);
      },
    },
    registrar: {
      async handler(this: ServerPlugin, i: ExtraRouteInput): Promise<Cliente> {
        return await registrar(this, i.body as ClienteInput);
      },
    },
  },
  /** En el server, los verbos son métodos directos (sin HTTP). */
  setup(this: ServerPlugin) {
    const v: VerbosClientes = {
      registrar: (input) => registrar(this, input),
      porContacto: (iapp, canal, valor) => porContacto(this, iapp, canal, valor),
      ficha: (icliente) => ficha(this, icliente),
      anotarContexto: (input) => anotarContexto(this, input),
    };
    Object.assign(this, v);
  },
  /** Crea sus tablas (y les suma columnas nuevas) en cualquier motor. */
  async seed(this: ServerPlugin) {
    for (const c of this.list) {
      await c.seed();
      await c.syncSchema({ keepExtra: true });
    }
  },
}) as ServerPluginDef;

/** `createServer(clientesServer, runtime)` con los verbos tipados. */
export function crearClientes(runtime: ServerPluginRuntime): ServerPlugin & VerbosClientes {
  return createServer(clientesServer, runtime) as ServerPlugin & VerbosClientes;
}
