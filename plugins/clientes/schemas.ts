/**
 * Tipos y Zod del plugin de CLIENTES: el DER de las personas que le compran a una app.
 *
 * Es TRANSVERSAL: toda app necesita saber quién es su cliente para atenderlo bien. Aquí vive la forma; el modelo (JSON de
 * DER) está en `index.ts` y los verbos de servidor en `server.ts`.
 *
 * Un CLIENTE (`icliente`) pertenece a una app (`iapp`) y puede tener varios CONTACTOS (un número de WhatsApp, un usuario
 * de Telegram, un correo…): el contacto es lo que permite reconocerlo cuando escribe. Cada cliente lleva su MAPA
 * (`jmapa`: sus relaciones y preferencias) y sus CONTEXTOS (resúmenes y embeddings por cliente, para el contexto global
 * del asistente). Las llaves son abiertas: no hay FK, el sistema mantiene la coherencia.
 */
import { z } from "zod";

/** Los canales por los que se reconoce a un cliente. */
export const CANALES_CLIENTE = ["wpp", "tg", "email", "tel", "web"] as const;
/** Un canal de contacto. */
export type CanalCliente = typeof CANALES_CLIENTE[number];

/** Los tipos de contexto que se guardan por cliente. */
export const TIPOS_CONTEXTO = ["resumen", "embedding", "mapa", "nota"] as const;
/** Un tipo de contexto. */
export type TipoContexto = typeof TIPOS_CONTEXTO[number];

/** Fila de un cliente. */
export type Cliente = {
  icliente: string;
  iapp: string;
  nombre: string;
  tdocumento: string | null;
  documento: string | null;
  jperfil: unknown;
  jmapa: unknown;
  bactivo: boolean;
  fhcre: string;
  fhult: string | null;
};

/** Fila de un contacto de cliente. */
export type ContactoCliente = {
  icontacto: string;
  icliente: string;
  canal: CanalCliente;
  valor: string;
  bprincipal: boolean;
  bverificado: boolean;
  fhcre: string;
};

/** Fila de un contexto de cliente (resumen, embedding, mapa o nota). */
export type ContextoCliente = {
  icontexto: string;
  icliente: string;
  tipo: TipoContexto;
  texto: string | null;
  jdatos: unknown;
  modelo: string | null;
  fhcre: string;
};

/** La ficha completa de un cliente. */
export type FichaCliente = { cliente: Cliente; contactos: ContactoCliente[]; contextos: ContextoCliente[] };

/** Zod del alta (o actualización por contacto) de un cliente. */
export const ZClienteInput = z.strictObject({
  iapp: z.string().trim().min(1).max(40),
  nombre: z.string().trim().min(1).max(160),
  tdocumento: z.string().trim().max(20).nullable().optional(),
  documento: z.string().trim().max(40).nullable().optional(),
  jperfil: z.unknown().optional(),
  jmapa: z.unknown().optional(),
  contacto: z.strictObject({
    canal: z.enum(CANALES_CLIENTE),
    valor: z.string().trim().min(1).max(160),
  }).optional(),
});
/** Datos para registrar un cliente. */
export type ClienteInput = z.infer<typeof ZClienteInput>;

/** Zod de la anotación de un contexto por cliente. */
export const ZContextoInput = z.strictObject({
  icliente: z.string().min(1).max(64),
  tipo: z.enum(TIPOS_CONTEXTO),
  texto: z.string().max(100000).nullable().optional(),
  jdatos: z.unknown().optional(),
  modelo: z.string().max(80).nullable().optional(),
});
/** Datos para anotar un contexto. */
export type ContextoInput = z.infer<typeof ZContextoInput>;

/** Verbos de servidor de clientes (sin HTTP). */
export type VerbosClientes = {
  registrar(input: ClienteInput): Promise<Cliente>;
  porContacto(iapp: string, canal: CanalCliente, valor: string): Promise<Cliente | null>;
  ficha(icliente: string): Promise<FichaCliente | null>;
  anotarContexto(input: ContextoInput): Promise<ContextoCliente>;
};
