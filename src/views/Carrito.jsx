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

   Con Redux, el carrito vive en el carritoSlice: esta vista y el contador del
   navbar leen el mismo dato del store. Cada operación (cambiar cantidad,
   quitar, vaciar) es un thunk; el backend devuelve el carrito completo ya
   actualizado y el slice lo guarda, así que la pantalla se refresca sola.
   ========================================================================== */

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Aviso from '../components/Aviso';
import Cargando from '../components/Cargando';
import Icono from '../components/Icono';
import LineaCarrito from '../components/LineaCarrito';
import PasosCompra from '../components/PasosCompra';
import Vacio from '../components/Vacio';
import { precio } from '../formato';
import {
  cambiarCantidad as cambiarCantidadThunk,
  limpiarErrorCarrito,
  quitarDelCarrito,
  vaciarCarrito,
} from '../store/carritoSlice';
import { avisar } from '../store/avisosSlice';

function Carrito() {
  /*
   * Todo viene del carritoSlice:
   * - datos: el carrito (lo pidió App cuando entró el comprador),
   * - cargando: la carga inicial,
   * - ocupado: hay una operación en curso, así el usuario no dispara dos
   *   cambios encima del mismo item,
   * - error: el último error del carrito.
   */
  const { datos: carrito, cargando, ocupado, error } = useSelector((state) => state.carrito);
  const dispatch = useDispatch();
  const navegar = useNavigate();

  // Al salir de la pantalla limpiamos el error, así no aparece la próxima vez.
  useEffect(() => {
    return () => dispatch(limpiarErrorCarrito());
  }, [dispatch]);

  /** Cambia la cantidad de una línea. */
  async function cambiarCantidad(item, cantidadNueva) {
    // Si baja a cero, lo que quiere es sacar el producto. El backend no acepta
    // cantidad 0 (@Min(1)), así que lo tratamos como un "quitar".
    if (cantidadNueva < 1) {
      quitar(item);
      return;
    }

    // Si falla, el error queda en el slice y se muestra arriba.
    dispatch(cambiarCantidadThunk({ itemId: item.id, cantidad: cantidadNueva }));
  }

  /** Saca una línea del carrito. */
  async function quitar(item) {
    try {
      await dispatch(quitarDelCarrito(item.id)).unwrap();
      dispatch(avisar('info', `Sacaste ${item.productName} del carrito.`));
    } catch {
      // El error ya quedó en el slice.
    }
  }

  /** Vacía el carrito completo. */
  async function vaciar() {
    // Es una acción destructiva, así que pedimos confirmación.
    if (!window.confirm('¿Seguro que querés vaciar el carrito?')) return;

    try {
      await dispatch(vaciarCarrito()).unwrap();
      dispatch(avisar('info', 'Vaciaste el carrito.'));
    } catch {
      // El error ya quedó en el slice.
    }
  }

  /* ---------------------------------------------------------------- */

  // Si todavía no llegó el carrito (por ejemplo, justo después de un F5),
  // mostramos la carga en vez de un "carrito vacío" que no es cierto.
  if (cargando || (!carrito && !error)) {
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

      <Aviso tipo="error" alCerrar={() => dispatch(limpiarErrorCarrito())}>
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
