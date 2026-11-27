/* ==========================================================================
   Carrito (primer paso de la compra)
   --------------------------------------------------------------------------
   Cubre del enunciado:
   - "Gestión del carrito de compras, con la posibilidad de agregar, eliminar o
     modificar productos".
   - "Realizar el checkout del carrito con el correspondiente cálculo
     automático del total de la compra": el total se ve acá, y el checkout
     en sí se hace en el paso siguiente, la vista de Pago (Pagar.jsx).

   Una decisión importante: el total NO se calcula en el frontend. Lo calcula
   el backend y nosotros mostramos lo que nos manda. Si cada lado hiciera su
   propia cuenta, podríamos mostrar un total distinto al que se cobra.

   Cada operación del carrito (cambiar cantidad, quitar, vaciar) devuelve el
   carrito completo ya actualizado, así que con esa respuesta refrescamos la
   pantalla sin pedir los datos otra vez.
   ========================================================================== */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Aviso from '../components/Aviso';
import Cargando from '../components/Cargando';
import Icono from '../components/Icono';
import LineaCarrito from '../components/LineaCarrito';
import PasosCompra from '../components/PasosCompra';
import Vacio from '../components/Vacio';
import { actualizarCantidad, quitarDelCarrito, vaciarCarrito } from '../api/carrito';
import { precio } from '../formato';

/**
 * El carrito y su estado de carga vienen de App, que es quien los tiene para
 * el contador del navbar. Si esta vista los pidiera por su cuenta, entrar al
 * carrito dispararía dos veces la misma request.
 */
function Carrito({ carrito, setCarrito, cargando, errorInicial, avisar }) {
  // Error propio de las operaciones que se hacen desde esta pantalla (cambiar
  // una cantidad, quitar, vaciar). Arranca con el que pueda traer la carga
  // inicial, si es que falló.
  const [error, setError] = useState(errorInicial || '');

  // "ocupado" bloquea los botones mientras hay una operación en curso, para
  // que el usuario no dispare dos cambios encima del mismo item.
  const [ocupado, setOcupado] = useState(false);

  const navegar = useNavigate();

  /** Cambia la cantidad de una línea. */
  async function cambiarCantidad(item, cantidadNueva) {
    // Si baja a cero, lo que quiere es sacar el producto. El backend no acepta
    // cantidad 0 (@Min(1)), así que lo tratamos como un "quitar".
    if (cantidadNueva < 1) {
      quitar(item);
      return;
    }

    setOcupado(true);
    setError('');

    try {
      setCarrito(await actualizarCantidad(item.id, cantidadNueva));
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  /** Saca una línea del carrito. */
  async function quitar(item) {
    setOcupado(true);
    setError('');

    try {
      setCarrito(await quitarDelCarrito(item.id));
      avisar('info', `Sacaste ${item.productName} del carrito.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  /** Vacía el carrito completo. */
  async function vaciar() {
    // Es una acción destructiva, así que pedimos confirmación.
    if (!window.confirm('¿Seguro que querés vaciar el carrito?')) return;

    setOcupado(true);
    setError('');

    try {
      setCarrito(await vaciarCarrito());
      avisar('info', 'Vaciaste el carrito.');
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  /* ---------------------------------------------------------------- */

  if (cargando) {
    return (
      <div className="contenedor">
        <Cargando texto="Abriendo tu carrito..." />
      </div>
    );
  }

  const items = carrito?.items ?? [];

  // ¿Alguna línea pide más unidades de las que hay en stock? Si pasa eso, el
  // checkout va a fallar, así que deshabilitamos el botón y lo explicamos.
  const hayProblemaDeStock = items.some((item) => item.quantity > item.stock);

  return (
    <div className="contenedor">
      {items.length > 0 && <PasosCompra actual={1} />}

      <div className="encabezado-pagina">
        <div>
          <h1>Tu carrito</h1>
          <p>
            {items.length === 0
              ? 'Todavía no agregaste nada.'
              : `${items.length} ${items.length === 1 ? 'producto' : 'productos'} en el carrito`}
          </p>
        </div>

        {items.length > 0 && (
          <div className="encabezado-acciones">
            <Link to="/" className="boton boton-borde">
              Seguir comprando
            </Link>
            <button
              type="button"
              className="boton boton-peligro"
              onClick={vaciar}
              disabled={ocupado}
            >
              Vaciar carrito
            </button>
          </div>
        )}
      </div>

      <Aviso tipo="error" alCerrar={() => setError('')}>
        {error}
      </Aviso>

      {items.length === 0 ? (
        <Vacio
          icono={'\u{1F6D2}'}
          titulo="Tu carrito está vacío"
          accion={
            <Link to="/" className="boton">
              Ver el catálogo
            </Link>
          }
        >
          Elegí algún juego del catálogo y va a aparecer acá.
        </Vacio>
      ) : (
        <div className="carrito">
          <ul className="carrito-lista panel">
            {items.map((item) => (
              <LineaCarrito
                key={item.id}
                item={item}
                alCambiarCantidad={cambiarCantidad}
                alQuitar={quitar}
                ocupado={ocupado}
              />
            ))}
          </ul>

          {/* ---------------- Resumen y checkout ---------------- */}
          <aside className="carrito-resumen panel">
            <h2>Resumen</h2>

            <ul className="resumen-lineas">
              {items.map((item) => (
                <li key={item.id}>
                  <span className="texto-chico">
                    {item.productName}
                    <span className="texto-gris"> x{item.quantity}</span>
                  </span>
                  <span className="texto-chico numero">{precio(item.subtotal)}</span>
                </li>
              ))}
            </ul>

            <div className="resumen-total">
              <span>Total</span>
              {/* Este total viene calculado del backend */}
              <strong>{precio(carrito.total)}</strong>
            </div>

            {hayProblemaDeStock && (
              <Aviso tipo="error">
                Hay productos con más unidades de las que quedan en stock. Ajustá las cantidades
                para poder comprar.
              </Aviso>
            )}

            {/* El checkout se hace en el paso siguiente, después de elegir
                cómo pagar. Acá solo avanzamos a esa pantalla. */}
            <button
              type="button"
              className="boton boton-coral boton-ancho"
              onClick={() => navegar('/pagar')}
              disabled={ocupado || hayProblemaDeStock}
            >
              Continuar al pago
              <Icono nombre="flecha" />
            </button>

            <p className="texto-chico texto-gris centrado" style={{ marginTop: '.75rem' }}>
              En el próximo paso elegís si pagás con crédito o débito, y en cuántas cuotas.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}

export default Carrito;
