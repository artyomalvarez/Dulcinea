/**
 * Fuente de datos elegida al compilar (Vite las lee en build, no en runtime):
 *  - 'local' (por defecto): modo demostración, todo vive en el navegador.
 *  - 'http': la app usa la API (Render + Supabase) y exige iniciar sesión.
 */
export type DataSource = 'local' | 'http';

export const DATA_SOURCE: DataSource =
  import.meta.env.VITE_DATA_SOURCE === 'http' ? 'http' : 'local';

export const IS_REMOTE: boolean = DATA_SOURCE === 'http';
