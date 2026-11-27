/* ==========================================================================
   Mis compras (historial de órdenes)
   --------------------------------------------------------------------------
   Es el listado de órdenes del usuario logueado. El backend lo trae ordenado
   de la más nueva a la más vieja y solo devuelve las del dueño del token:
   nadie puede ver las compras de otra persona.
   ========================================================================== */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Aviso from '../components/Aviso';
import Cargando from '../components/Cargando';
import Paginador from '../components/Paginador';
import Vacio from '../components/Vacio';
import { obtenerMisOrdenes } from '../api/ordenes';
import { fechaHora, precio } from '../formato';

const POR_PAGINA = 10;

function MisCompras() {
  const [ordenes, setOrdenes] = useState([]);
  const [pagina, setPagina] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const control = new AbortController();

    setCargando(true);
    setError('');

    obtenerMisOrdenes({ page: pagina, size: POR_PAGINA }, control.signal)
      .then((respuesta) => {
        if (control.signal.aborted) return;
        setOrdenes(respuesta.content ?? []);
        setTotalPaginas(respuesta.totalPages ?? 0);
      })
      .catch((e) => {
        if (!control.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!control.signal.aborted) setCargando(false);
      });

    return () => control.abort();
  }, [pagina]);

  if (cargando) {
    return (
      <div className="contenedor">
        <Cargando texto="Buscando tus compras..." />
      </div>
    );
  }

  return (
    <div className="contenedor">
      <div className="encabezado-pagina">
        <div>
          <h1>Mis compras</h1>
          <p>Todas las compras que hiciste en Mesa Llena.</p>
        </div>
      </div>

      <Aviso tipo="error">{error}</Aviso>

      {ordenes.length === 0 && !error ? (
        <Vacio
          icono={'\u{1F4E6}'}
          titulo="Todavía no compraste nada"
          accion={
            <Link to="/" className="boton">
              Ver el catálogo
            </Link>
          }
        >
          Cuando termines una compra te va a quedar registrada acá.
        </Vacio>
      ) : (
        <>
          <ul className="lista-ordenes">
            {ordenes.map((orden) => {
              // Cuántas unidades se llevó en total, que no es lo mismo que
              // cuántos productos distintos tiene la compra.
              const unidades = orden.items.reduce((suma, item) => suma + item.quantity, 0);

              return (
                <li key={orden.id}>
                  {/* La orden viaja en el state: el detalle ya tiene todo lo que
                      necesita y no la vuelve a pedir al backend. */}
                  <Link to={`/mis-compras/${orden.id}`} state={{ orden }} className="orden panel">
                    <div className="orden-datos">
                      <div className="orden-encabezado">
                        <h3 className="sin-margen">Compra #{orden.id}</h3>
                        <span className="etiqueta etiqueta-confirmada">Confirmada</span>
                      </div>

                      <p className="texto-chico texto-gris sin-margen">
                        {fechaHora(orden.date)} &middot; {unidades}{' '}
                        {unidades === 1 ? 'unidad' : 'unidades'}
                        {/* Las compras anteriores al pago no tienen tarjeta */}
                        {orden.cardLast4 && (
                          <>
                            {' '}
                            &middot; {orden.cardBrand === 'TARJETA' ? 'Tarjeta' : orden.cardBrand}{' '}
                            terminada en {orden.cardLast4}
                          </>
                        )}
                      </p>

                      <ul className="orden-productos">
                        {/* Los primeros tres nombres, como adelanto */}
                        {orden.items.slice(0, 3).map((item) => (
                          <li key={item.id}>
                            {item.productName}
                            {item.quantity > 1 && (
                              <span className="texto-gris"> x{item.quantity}</span>
                            )}
                          </li>
                        ))}
                        {orden.items.length > 3 && (
                          <li className="texto-gris">y {orden.items.length - 3} más</li>
                        )}
                      </ul>
                    </div>

                    <div className="orden-total">
                      <span className="texto-chico texto-gris">Total</span>
                      <strong>{precio(orden.total)}</strong>
                      <span className="orden-ver">Ver detalle &rarr;</span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          <Paginador pagina={pagina} totalPaginas={totalPaginas} alCambiarPagina={setPagina} />
        </>
      )}
    </div>
  );
}

export default MisCompras;
