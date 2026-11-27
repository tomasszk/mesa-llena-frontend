/* ==========================================================================
   Panel de la tienda: productos dados de baja
   --------------------------------------------------------------------------
   La baja de un producto es lógica: el backend no lo borra, lo marca con
   active = false para no romper las compras que ya lo incluyen. Como sigue
   en la base, la tienda lo puede volver a publicar desde acá con las mismas
   fotos, precio y stock, sin tener que cargarlo de nuevo.

   - GET   /products/inactive        thunk cargarDadosDeBaja (solo ADMIN)
   - PATCH /products/{id}/activate   thunk reactivar

   La lista vive en el productosSlice ("dadosDeBaja"). Cuando el backend
   confirma una reactivación, el slice saca el producto de la lista: no hace
   falta volver a pedirla.
   ========================================================================== */

import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import Aviso from '../../components/Aviso';
import Cargando from '../../components/Cargando';
import Vacio from '../../components/Vacio';
import { precio, primeraImagen } from '../../formato';
import { cargarDadosDeBaja, reactivar } from '../../store/productosSlice';
import { avisar } from '../../store/avisosSlice';

function AdminProductosBaja() {
  const {
    dadosDeBaja: productos,
    cargandoDadosDeBaja: cargando,
    errorDadosDeBaja: errorCarga,
    ocupado,
  } = useSelector((state) => state.productos);
  const dispatch = useDispatch();

  // El error de una reactivación, propio de esta pantalla.
  const [errorOperacion, setError] = useState('');
  const error = errorOperacion || errorCarga;

  // Cuál se está reactivando, para mostrar "Reactivando..." solo en ese botón.
  const [reactivandoId, setReactivandoId] = useState(null);

  useEffect(() => {
    // Si se cierra la pantalla antes de que llegue la respuesta, cancelamos.
    const pedido = dispatch(cargarDadosDeBaja());
    return () => pedido.abort();
  }, [dispatch]);

  /** Vuelve a publicar el producto. */
  function volverAPublicar(producto) {
    setReactivandoId(producto.id);
    setError('');

    dispatch(reactivar(producto.id))
      .unwrap()
      .then(() => dispatch(avisar('exito', `${producto.name} volvió al catálogo.`)))
      .catch((e) => setError(e.message))
      .finally(() => setReactivandoId(null));
  }

  return (
    <div className="contenedor">
      <nav className="migas">
        <Link to="/admin/productos">Productos</Link>
        <span aria-hidden="true">/</span>
        <span className="texto-gris">Dados de baja</span>
      </nav>

      <div className="encabezado-pagina">
        <div>
          <h1>Productos dados de baja</h1>
          <p>
            No aparecen en el catálogo. Al reactivarlos vuelven con las mismas fotos, precio y
            stock.
          </p>
        </div>

        <Link to="/admin/productos" className="boton boton-borde">
          Ver los publicados
        </Link>
      </div>

      <Aviso tipo="error" alCerrar={() => setError('')}>
        {error}
      </Aviso>

      {cargando ? (
        <Cargando texto="Buscando los productos dados de baja..." />
      ) : productos.length === 0 ? (
        <Vacio
          icono={'\u{1F4E6}'}
          titulo="No hay productos dados de baja"
          accion={
            <Link to="/admin/productos" className="boton">
              Volver a los productos
            </Link>
          }
        >
          Cuando des de baja un producto, va a aparecer acá por si lo querés volver a publicar.
        </Vacio>
      ) : (
        <div className="panel">
          <div className="tabla-scroll">
            <table>
              <thead>
                <tr>
                  <th></th>
                  <th>Producto</th>
                  <th>Categoría</th>
                  <th className="numero">Precio final</th>
                  <th className="numero">Stock</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {productos.map((producto) => {
                  const imagen = primeraImagen(producto);

                  return (
                    <tr key={producto.id}>
                      <td>
                        <div className="miniatura-tabla">
                          {imagen ? (
                            <img src={imagen} alt="" />
                          ) : (
                            <div className="imagen-faltante" aria-hidden="true">
                              {'\u{1F3B2}'}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Sin link al detalle: dado de baja, el detalle da 404. */}
                      <td>
                        <strong>{producto.name}</strong>
                        <br />
                        <span className="texto-chico texto-gris">#{producto.id}</span>
                      </td>

                      <td>
                        <span className="etiqueta etiqueta-categoria">
                          {producto.categoryDescription}
                        </span>
                      </td>

                      <td className="numero">{precio(producto.finalPrice)}</td>

                      <td className="numero">
                        {producto.stock === 0 ? (
                          <span className="etiqueta etiqueta-agotado">Agotado</span>
                        ) : (
                          producto.stock
                        )}
                      </td>

                      <td>
                        <div className="celda-acciones">
                          <button
                            type="button"
                            className="boton boton-secundario boton-chico"
                            onClick={() => volverAPublicar(producto)}
                            disabled={ocupado}
                          >
                            {reactivandoId === producto.id ? 'Reactivando...' : 'Reactivar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminProductosBaja;
