/* ==========================================================================
   Ayudas para el formulario de pago con tarjeta
   --------------------------------------------------------------------------
   Estas validaciones son para la EXPERIENCIA de uso: avisarle al comprador
   que se equivocó antes de mandar nada. La validación que cuenta es la del
   backend (PaymentServiceImpl), que repite los mismos controles. Nunca hay
   que confiar solo en lo que valida el navegador.
   ========================================================================== */

/** Deja solo los dígitos de un texto ("4111 1111-11" -> "41111111"). */
export function soloDigitos(texto) {
  return texto.replace(/\D/g, '');
}

/** La marca sale de los primeros dígitos, igual que en el backend. */
export function detectarMarca(numero) {
  if (/^4/.test(numero)) return 'VISA';
  if (/^3[47]/.test(numero)) return 'AMEX';

  const dos = Number(numero.slice(0, 2));
  const cuatro = Number(numero.slice(0, 4));
  if ((dos >= 51 && dos <= 55) || (cuatro >= 2221 && cuatro <= 2720)) return 'MASTERCARD';

  return null;
}

/** Cuántos dígitos tiene el código de seguridad: 4 en American Express, 3 en el resto. */
export function largoCodigo(marca) {
  return marca === 'AMEX' ? 4 : 3;
}

/**
 * Agrupa el número como viene impreso en la tarjeta: de a 4, salvo American
 * Express que va 4-6-5. Recibe solo dígitos.
 */
export function agruparNumero(numero) {
  const grupos = detectarMarca(numero) === 'AMEX' ? [4, 6, 5] : [4, 4, 4, 4, 3];
  const partes = [];
  let desde = 0;

  for (const largo of grupos) {
    if (desde >= numero.length) break;
    partes.push(numero.slice(desde, desde + largo));
    desde += largo;
  }
  return partes.join(' ');
}

/**
 * Algoritmo de Luhn: desde la derecha se duplica un dígito sí y uno no (si el
 * doble pasa de 9 se le resta 9) y se suma todo. El número es válido si la
 * suma es múltiplo de 10. Así detecta un número mal tipeado.
 */
export function pasaLuhn(numero) {
  let suma = 0;
  let duplicar = false;

  for (let i = numero.length - 1; i >= 0; i--) {
    let digito = Number(numero[i]);
    if (duplicar) {
      digito *= 2;
      if (digito > 9) digito -= 9;
    }
    suma += digito;
    duplicar = !duplicar;
  }
  return numero.length > 0 && suma % 10 === 0;
}

/** Formatea el vencimiento mientras se escribe: "1228" -> "12/28". */
export function formatearVencimiento(texto) {
  const digitos = soloDigitos(texto).slice(0, 4);
  return digitos.length > 2 ? `${digitos.slice(0, 2)}/${digitos.slice(2)}` : digitos;
}

/**
 * Separa "MM/AA" en mes y año de 4 cifras, que es como lo pide el backend.
 * Devuelve null si el formato no está completo.
 */
export function leerVencimiento(texto) {
  const coincide = /^(\d{2})\/(\d{2})$/.exec(texto);
  if (!coincide) return null;
  return { mes: Number(coincide[1]), anio: 2000 + Number(coincide[2]) };
}

/** true si la tarjeta ya venció. Una tarjeta vence al terminar el mes que dice. */
export function estaVencida({ mes, anio }) {
  const hoy = new Date();
  const mesActual = hoy.getFullYear() * 12 + hoy.getMonth() + 1;
  return anio * 12 + mes < mesActual;
}
