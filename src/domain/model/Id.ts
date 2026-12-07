/**
 * Identificador único de entidad.
 *
 * Se genera exclusivamente a través del puerto IdGenerator (adaptador
 * system: crypto.randomUUID). Prohibido Date.now() / Math.random() en
 * dominio y aplicación.
 */
export type Id = string;

export const newId = (id: string): Id => id;
