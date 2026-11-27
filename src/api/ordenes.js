/* ==========================================================================
   Checkout y órdenes  ->  /orders
   --------------------------------------------------------------------------
   Igual que el carrito: el usuario sale del token, nunca de la URL.
   ========================================================================== */

import { get, post } from './cliente';

/**
 * Checkout del carrito con el pago (simulado).
 *
 * Solo recibe los datos de la tarjeta: de quién es el carrito el backend lo
 * saca del token. El cuerpo es la CheckoutRequest del backend:
 *   { paymentMethod, cardHolder, cardNumber, expiryMonth, expiryYear, cvv, installments }
 *
 * Del otro lado, en una sola transacción, el backend: valida que el carrito no
 * esté vacío, revalida el stock de cada línea, congela el precio y el descuento
 * de cada producto, calcula el total, descuenta el stock, cobra con la
 * pasarela simulada y vacía el carrito. Si una línea falla o la tarjeta se
 * rechaza, no se descuenta el stock de ninguna y no se crea la orden.
 *
 * Devuelve la OrderResponse con el detalle de la compra y del pago. De la
 * tarjeta solo vuelven la marca y los últimos 4 números.
 */
export function hacerCheckout(pago) {
  return post('/orders/checkout', pago, true);
}

/** Historial de compras del usuario logueado (el Page de Spring). */
export function obtenerMisOrdenes({ page = 0, size = 10 } = {}, senal) {
  return get(`/orders/my?page=${page}&size=${size}`, true, senal);
}

/**
 * Detalle de una orden propia.
 * Si el id es de la orden de otra persona, el backend responde 404 y no 403:
 * así no le confirma a nadie que esa orden existe.
 */
export function obtenerOrden(id, senal) {
  return get(`/orders/${id}`, true, senal);
}
