/** Primera letra en mayúscula (sentence case) para valores de datos en minúscula: "en espera" → "En espera". */
export function sentence(value: string) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}
