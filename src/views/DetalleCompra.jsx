/* ==========================================================================
   Detalle de una compra
   --------------------------------------------------------------------------
   Sirve para dos cosas: es el comprobante que se ve apenas termina el
   checkout, y es el detalle al que se entra después desde "Mis compras".

   Los precios que se muestran acá son los que tenía el producto EN EL MOMENTO
   de la compra, no los de hoy. El backend los congela en el OrderItem cuando
   se hace el checkout, justamente para que una orden vieja no cambie de total
   si mañana cambiamos el precio del juego.

   La orden viene del ordenesSlice. Si venimos de pagar, ya está en el store
   (el thunk "pagar" la deja como orden actual) y el comprobante aparece al
   instante; igual se vuelve a pedir al backend para mostrar lo guardado.

   El cartel verde de "pago aprobado" aparece solo cuando venimos del pago.
   Eso lo sabemos por el state que nos manda la vista de Pago al navegar hasta
   acá: si alguien entra a esta dirección más tarde, no hay state y el cartel
   no se muestra.
   ========================================================================== */

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useParams } from 'react-router-dom';
import Aviso from '../components/Aviso';
import Cargando from '../components/Cargando';
import Icono from '../components/Icono';
import PasosCompra from '../components/PasosCompra';
import { fechaHora, precio } from '../formato';
import { buscarOrden, cargarOrden } from '../store/ordenesSlice';

function DetalleCompra() {
  const { id } = useParams();
  const ubicacion = useLocation();

  const recienComprada = ubicacion.state?.recienComprada === true;

  const { cargandoActual, errorActual: error } = useSelector((state) => state.ordenes);
  const dispatch = useDispatch();

  // La orden de esta dirección, si el store ya la tiene: la que se acaba de
  // pagar o una de la página de "Mis compras". Puede haber otra orden en el
  // store (la que se miró antes): buscarOrden solo devuelve la de este id.
  const orden = useSelector((state) => buscarOrden(state.ordenes, id));

  // Si ya la tenemos, el condition de cargarOrden ni siquiera la pide.
  useEffect(() => {
    const pedido = dispatch(cargarOrden(id));
    return () => pedido.abort();
  }, [dispatch, id]);

  if (!orden && (cargandoActual || !error)) {
    return (
      <div className="contenedor">
        <Cargando texto="Buscando la compra..." />
      </div>
    );
  }

  if (!orden) {
    return (
      <div className="contenedor">
        {/* Si la orden es de otra persona el backend responde 404, no 403: así
            no le confirma a nadie que esa compra existe. */}
        <Aviso tipo="error">{error || 'No encontramos esta compra.'}</Aviso>
        <Link to="/mis-compras" className="boton">
          Volver a mis compras
        </Link>
      </div>
    );
  }

  // Cuántas unidades se compraron en total (no cuántas líneas).
  const unidades = orden.items.reduce((suma, item) => suma + item.quantity, 0);

  return (
    <div className="contenedor">
      <nav className="migas">
        <Link to="/mis-compras">Mis compras</Link>
        <span aria-hidden="true">/</span>
        <span className="texto-gris">Compra #{orden.id}</span>
      </nav>

      {recienComprada && (
        <>
          <PasosCompra actual={3} />

          <div className="comprobante-exito">
            <div className="comprobante-icono" aria-hidden="true">
              {'✓'}
            </div>
            <div>
              <h2 className="sin-margen">¡Pago aprobado! Tu compra está confirmada</h2>
              <p className="sin-margen">
                Ya descontamos el stock de cada juego y te guardamos la compra en tu historial.
              </p>
            </div>
          </div>
        </>
      )}

      <div className="encabezado-pagina">
        <div>
          <h1>Compra #{orden.id}</h1>
          <p>
            {fechaHora(orden.date)} &middot; {unidades}{' '}
            {unidades === 1 ? 'unidad' : 'unidades'}
          </p>
        </div>

        <Link to="/" className="boton boton-borde">
          Seguir comprando
        </Link>
      </div>

      <div className="panel">
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th className="numero">Precio unitario</th>
                <th className="numero">Descuento</th>
                <th className="numero">Cantidad</th>
                <th className="numero">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {orden.items.map((item) => {
                /*
                 * Cuidado con el precio que se muestra: la orden guarda
                 * unitPrice como el precio DE LISTA y el descuento aparte, así
                 * que mostrar unitPrice tal cual no cierra con el subtotal
                 * (54.999 x 2 no da 93.498,30). Lo que pago el usuario por
                 * unidad sale de dividir el subtotal por la cantidad, que
                 * además lo calculó el backend. El precio de lista queda
                 * tachado al lado, igual que en el catálogo y en el carrito.
                 */
                const pagadoPorUnidad = Number(item.subtotal) / item.quantity;

                return (
                  <tr key={item.id}>
                    <td>
                      {/* El producto puede haber sido dado de baja después de
                          la compra. El nombre quedó guardado en la orden, así
                          que la compra se sigue viendo bien igual. */}
                      <Link to={`/productos/${item.productId}`}>{item.productName}</Link>
                    </td>
                    <td className="numero">
                      {precio(pagadoPorUnidad)}
                      {item.discount > 0 && (
                        <>
                          <br />
                          <span className="precio-tachado">{precio(item.unitPrice)}</span>
                        </>
                      )}
                    </td>
                    <td className="numero">
                      {item.discount > 0 ? (
                        <span className="etiqueta etiqueta-oferta">-{item.discount}%</span>
                      ) : (
                        <span className="texto-gris">&mdash;</span>
                      )}
                    </td>
                    <td className="numero">{item.quantity}</td>
                    <td className="numero">
                      <strong>{precio(item.subtotal)}</strong>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="resumen-total" style={{ marginTop: '1rem' }}>
          <span>Total de la compra</span>
          <strong>{precio(orden.total)}</strong>
        </div>
      </div>

      {/* Datos del pago. Las compras que se hicieron antes de que existiera
          el pago simulado no los tienen, y en ese caso no se muestra nada. */}
      {orden.cardLast4 && (
        <div className="panel comprobante-pago">
          <h2 className="pago-titulo">
            <Icono nombre="tarjeta" />
            Pago
          </h2>

          <dl className="datos-pago">
            <div>
              <dt>Medio de pago</dt>
              <dd>{orden.paymentMethod === 'DEBIT_CARD' ? 'Tarjeta de débito' : 'Tarjeta de crédito'}</dd>
            </div>
            <div>
              <dt>Tarjeta</dt>
              <dd>
                {orden.cardBrand === 'TARJETA' ? 'Tarjeta' : orden.cardBrand} terminada en{' '}
                {orden.cardLast4}
              </dd>
            </div>
            <div>
              <dt>Cuotas</dt>
              <dd>
                {orden.installments > 1
                  ? `${orden.installments} cuotas sin interés de ${precio(orden.installmentAmount)}`
                  : `1 pago de ${precio(orden.total)}`}
              </dd>
            </div>
            <div>
              <dt>Código de operación</dt>
              <dd className="codigo-operacion">{orden.paymentCode}</dd>
            </div>
          </dl>

          <p className="pago-simulado sin-margen">
            <Icono nombre="candado" tamanio={16} />
            Pago simulado: no se realizó ningún cobro real.
          </p>
        </div>
      )}
    </div>
  );
}

export default DetalleCompra;
