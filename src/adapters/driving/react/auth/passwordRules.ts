/** Mismas reglas que exige el servidor (8+ caracteres, una minúscula y un número). */
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return 'Tu contraseña necesita al menos 8 letras o números.';
  if (!/[a-z]/.test(password)) return 'Agrega al menos una letra minúscula.';
  if (!/[0-9]/.test(password)) return 'Agrega al menos un número.';
  return null;
}
