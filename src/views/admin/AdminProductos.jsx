/* ==========================================================================
   Panel de la tienda: productos
   --------------------------------------------------------------------------
   Cubre los puntos de "Gestión de Productos" del enunciado:
   - alta de la publicación con una o más fotos (en FormularioProducto),
   - modificación de la publicación,
   - manejo del stock,
   - gestión de descuentos sobre productos individuales,
   - baja del producto (los dados de baja se reactivan en AdminProductosBaja).

   El stock y el descuento se editan desde la misma tabla porque son las dos
   cosas que la tienda cambia más seguido, y el backend tiene un endpoint
   dedicado para cada una (PATCH /products/{id}/stock y /discount). No hace
   falta abrir el formulario completo para tocar un número.

   Con Redux: la lista sale del productosSlice, y cambiar stock, descuento o
   dar de baja son thunks. Cuando el backend responde, el slice reemplaza (o
   saca) el producto en la lista, así que no hace falta volver a pedirla.
   ========================================================================== */

import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import Aviso from '../../components/Aviso';
import Cargando from '../../components/Cargando';
import Paginador from '../../components/Paginador';
import Vacio from '../../components/Vacio';
import { precio, primeraImagen } from '../../formato';
import {
  cambiarDescuento,
  cambiarStock,
  cargarProductos,
  darDeBaja,
} from '../../store/productosSlice';
import { avisar } from '../../store/avisosSlice';

const POR_PAGINA = 15;

function AdminProductos() {
  const {
    lista: productos,
    totalPaginas,
    totalElementos,
    cargando,
    error: errorCarga,
    ocupado,
  } = useSelector((state) => state.productos);
  const dispatch = useDispatch();

  const [pagina, setPagina] = useState(0);
  const totalProductos = totalElementos ?? 0;

  // Errores de validación o de una operación, propios de esta pantalla.
  const [errorOperacion, setError] = useState('');
  const error = errorOperacion || errorCarga;

  /**
   * Qué celda se está editando: { id, campo, valor }.
   * Dejamos editar una sola a la vez para que no queden tres inputs abiertos
   * y el usuario pierda de vista cuál guardó y cuál no.
   */
  const [edicion, setEdicion] = useState(null);

  // Se incrementa después de una baja para volver a pedir el listado (así
  // la página se completa con el producto que sigue).
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const pedido = dispatch(cargarProductos({ page: pagina, size: POR_PAGINA }));
    return () => pedido.abort();
  }, [dispatch, pagina, version]);

  function empezarEdicion(producto, campo) {
    setEdicion({
      id: producto.id,
      campo,
      valor: campo === 'stock' ? producto.stock : producto.discount,
    });
  }

  /** Guarda la celda que se estaba editando. */
  async function guardarEdicion() {
    const { id, campo, valor } = edicion;

    // Validamos los mismos límites que valida el backend, para avisarle al
    // usuario antes de mandar una request que ya sabemos que va a fallar.
    const numero = Number(valor);

    if (valor === '' || Number.isNaN(numero) || numero < 0) {
      setError(
        campo === 'stock'
          ? 'El stock tiene que ser un número de 0 o más.'
          : 'El descuento tiene que ser un número entre 0 y 100.',
      );
      return;
    }

    if (campo === 'discount' && numero > 100) {
      setError('El descuento no puede superar el 100%.');
      return;
    }

    setError('');

    try {
      // El slice reemplaza el producto en la lista con el que devuelve el backend.
      await dispatch(
        campo === 'stock'
          ? cambiarStock({ id, stock: numero })
          : cambiarDescuento({ id, discount: numero }),
      ).unwrap();

      setEdicion(null);
      dispatch(avisar('exito', campo === 'stock' ? 'Stock actualizado.' : 'Descuento actualizado.'));
    } catch (e) {
      setError(e.message);
    }
  }

  /** Baja del producto. En el backend es una baja lógica. */
  async function borrar(producto) {
    const confirmado = window.confirm(
      `¿Dar de baja "${producto.name}"?\n\n` +
        'Va a dejar de aparecer en el catálogo y se va a quitar de los carritos. ' +
        'Las compras ya hechas no se tocan, y lo podés reactivar desde "Dados de baja".',
    );
    if (!confirmado) return;

    setError('');

    try {
      await dispatch(darDeBaja(producto.id)).unwrap();
      dispatch(
        avisar('exito', `Diste de baja ${producto.name}. Lo podés reactivar desde "Dados de baja".`),
      );

      // Si era el último producto de la página, retrocedemos una página para
      // no quedar mirando una tabla vacía.
      if (productos.length === 1 && pagina > 0) {
        setPagina(pagina - 1);
      } else {
        setVersion(version + 1);
      }
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="contenedor">
      <div className="encabezado-pagina">
        <div>
          <h1>Productos</h1>
          <p>
            {totalProductos} {totalProductos === 1 ? 'producto publicado' : 'productos publicados'}{' '}
            en Mesa Llena.
          </p>
        </div>

        <div className="encabezado-acciones">
          <Link to="/admin/productos/baja" className="boton boton-borde">
            Dados de baja
          </Link>
          <Link to="/admin/productos/nuevo" className="boton">
            + Publicar producto
          </Link>
        </div>
      </div>

      <Aviso tipo="error" alCerrar={() => setError('')}>
        {error}
      </Aviso>

      {cargando ? (
        <Cargando texto="Cargando los productos..." />
      ) : productos.length === 0 ? (
        <Vacio
          icono={'\u{1F3B2}'}
          titulo="Todavía no hay productos publicados"
          accion={
            <Link to="/admin/productos/nuevo" className="boton">
              Publicar el primero
            </Link>
          }
        >
          Cargá un juego con su foto, su precio y su categoría para que aparezca en el catálogo.
        </Vacio>
      ) : (
        <>
          <div className="panel">
            <div className="tabla-scroll">
              <table>
                <thead>
                  <tr>
                    <th></th>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th className="numero">Precio</th>
                    <th className="numero">Descuento</th>
                    <th className="numero">Precio final</th>
                    <th className="numero">Stock</th>
                    <th></th>
                  </tr>
                </thead>

                <tbody>
                  {productos.map((producto) => {
                    const imagen = primeraImagen(producto);
                    const editandoStock =
                      edicion?.id === producto.id && edicion.campo === 'stock';
                    const editandoDescuento =
                      edicion?.id === producto.id && edicion.campo === 'discount';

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

                        <td>
                          <Link to={`/productos/${producto.id}`}>
                            <strong>{producto.name}</strong>
                          </Link>
                          <br />
                          <span className="texto-chico texto-gris">#{producto.id}</span>
                        </td>

                        <td>
                          <span className="etiqueta etiqueta-categoria">
                            {producto.categoryDescription}
                          </span>
                        </td>

                        <td className="numero">{precio(producto.price)}</td>

                        {/* ---- Descuento editable ---- */}
                        <td className="numero">
                          {editandoDescuento ? (
                            <div className="edicion-celda">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                value={edicion.valor}
                                onChange={(e) =>
                                  setEdicion({ ...edicion, valor: e.target.value })
                                }
                                onFocus={(e) => e.target.select()}
                                autoFocus
                              />
                              <button
                                type="button"
                                className="boton boton-secundario boton-chico"
                                onClick={guardarEdicion}
                                disabled={ocupado}
                              >
                                {'✓'}
                              </button>
                              <button
                                type="button"
                                className="boton boton-borde boton-chico"
                                onClick={() => setEdicion(null)}
                                disabled={ocupado}
                              >
                                {'✕'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="boton-texto"
                              onClick={() => empezarEdicion(producto, 'discount')}
                              title="Editar el descuento"
                            >
                              {producto.discount > 0 ? `${producto.discount}%` : 'sin descuento'}
                            </button>
                          )}
                        </td>

                        <td className="numero">
                          <strong>{precio(producto.finalPrice)}</strong>
                        </td>

                        {/* ---- Stock editable ---- */}
                        <td className="numero">
                          {editandoStock ? (
                            <div className="edicion-celda">
                              <input
                                type="number"
                                min="0"
                                value={edicion.valor}
                                onChange={(e) =>
                                  setEdicion({ ...edicion, valor: e.target.value })
                                }
                                onFocus={(e) => e.target.select()}
                                autoFocus
                              />
                              <button
                                type="button"
                                className="boton boton-secundario boton-chico"
                                onClick={guardarEdicion}
                                disabled={ocupado}
                              >
                                {'✓'}
                              </button>
                              <button
                                type="button"
                                className="boton boton-borde boton-chico"
                                onClick={() => setEdicion(null)}
                                disabled={ocupado}
                              >
                                {'✕'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="boton-texto"
                              onClick={() => empezarEdicion(producto, 'stock')}
                              title="Editar el stock"
                            >
                              {producto.stock === 0 ? (
                                <span className="etiqueta etiqueta-agotado">Agotado</span>
                              ) : (
                                producto.stock
                              )}
                            </button>
                          )}
                        </td>

                        <td>
                          <div className="celda-acciones">
                            <Link
                              to={`/admin/productos/${producto.id}/editar`}
                              className="boton boton-borde boton-chico"
                            >
                              Editar
                            </Link>
                            <button
                              type="button"
                              className="boton boton-peligro boton-chico"
                              onClick={() => borrar(producto)}
                              disabled={ocupado}
                            >
                              Dar de baja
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

          <Paginador pagina={pagina} totalPaginas={totalPaginas} alCambiarPagina={setPagina} />
        </>
      )}
    </div>
  );
}

export default AdminProductos;
