/* ==========================================================================
   Alta y modificación de un producto
   --------------------------------------------------------------------------
   El mismo componente sirve para las dos cosas. Lo que decide el modo es si la
   URL trae un id: /admin/productos/nuevo no lo trae, y
   /admin/productos/7/editar sí.

   Este es el único formulario de toda la aplicación que NO manda JSON.
   El endpoint de productos recibe multipart/form-data porque junto con los
   datos suben los archivos de las fotos, así que armamos un FormData.
   Importante: el Content-Type no se pone a mano. Lo tiene que poner el
   navegador, porque necesita agregarle el "boundary" que separa cada parte.
   ========================================================================== */

import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Aviso from '../../components/Aviso';
import Cargando from '../../components/Cargando';
import { cargarProducto, crearProducto, editarProducto } from '../../store/productosSlice';
import { cargarCategorias } from '../../store/categoriasSlice';
import { avisar } from '../../store/avisosSlice';
import { imagenBase64, precio } from '../../formato';

const CAMPOS_VACIOS = {
  name: '',
  description: '',
  price: '',
  stock: '',
  discount: '0',
  categoryId: '',
  // Ficha del juego. Es opcional: si queda vacía, el producto se publica
  // igual y el detalle simplemente no muestra esos datos.
  minPlayers: '',
  maxPlayers: '',
  durationMinutes: '',
  minAge: '',
  howToPlay: '',
};

// Lo que acepta el <input type="file"> y lo que validamos antes de subir.
const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const TAMANIO_MAXIMO = 5 * 1024 * 1024; // 5 MB por foto

function FormularioProducto() {
  const { id } = useParams();
  const esEdicion = Boolean(id);
  const navegar = useNavigate();

  // Del store: las categorías para el <select> y si se está guardando.
  const categorias = useSelector((state) => state.categorias.lista);
  const enviando = useSelector((state) => state.productos.ocupado);
  const dispatch = useDispatch();

  // Lo que se está cargando en el formulario es un borrador de esta pantalla:
  // queda en useState hasta que se aprieta "Guardar".
  const [datos, setDatos] = useState(CAMPOS_VACIOS);

  // Las fotos nuevas que eligió el usuario (objetos File del navegador).
  const [archivos, setArchivos] = useState([]);
  // Las URL temporales para poder previsualizarlas antes de subirlas.
  const [previsualizaciones, setPrevisualizaciones] = useState([]);
  // Las fotos que el producto ya tenía (solo en modo edición).
  const [imagenesActuales, setImagenesActuales] = useState([]);

  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(esEdicion);

  /* ------------------------------------------------------------------
     Las categorías se necesitan siempre: sin categoría no se puede publicar.
     Si ya están en el store, no se vuelven a pedir.
     ------------------------------------------------------------------ */
  useEffect(() => {
    dispatch(cargarCategorias());
  }, [dispatch]);

  /* ------------------------------------------------------------------
     En modo edición traemos el producto y llenamos el formulario con lo que
     ya tenía cargado.
     ------------------------------------------------------------------ */
  useEffect(() => {
    if (!esEdicion) return;

    let cancelado = false;

    // unwrap() nos da el producto para llenar el borrador del formulario.
    const pedido = dispatch(cargarProducto(id));
    pedido
      .unwrap()
      .then((producto) => {
        if (cancelado) return;

        setDatos({
          name: producto.name ?? '',
          description: producto.description ?? '',
          price: String(producto.price ?? ''),
          stock: String(producto.stock ?? ''),
          discount: String(producto.discount ?? 0),
          categoryId: String(producto.categoryId ?? ''),
          minPlayers: producto.minPlayers == null ? '' : String(producto.minPlayers),
          maxPlayers: producto.maxPlayers == null ? '' : String(producto.maxPlayers),
          durationMinutes:
            producto.durationMinutes == null ? '' : String(producto.durationMinutes),
          minAge: producto.minAge == null ? '' : String(producto.minAge),
          howToPlay: producto.howToPlay ?? '',
        });
        setImagenesActuales(producto.images ?? []);
      })
      .catch((e) => {
        if (!cancelado) setError(e.message);
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    // Si se cierra el formulario antes de que llegue, cortamos el pedido.
    return () => {
      cancelado = true;
      pedido.abort();
    };
  }, [dispatch, id, esEdicion]);

  /* ------------------------------------------------------------------
     Previsualización de las fotos elegidas.

     createObjectURL le da al navegador una dirección temporal para mostrar un
     archivo que todavía está en la máquina del usuario. Esas direcciones
     ocupan memoria hasta que se liberan, así que la limpieza del useEffect
     las libera cuando cambian los archivos o cuando se cierra la pantalla.
     ------------------------------------------------------------------ */
  useEffect(() => {
    const urls = archivos.map((archivo) => URL.createObjectURL(archivo));
    setPrevisualizaciones(urls);

    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [archivos]);

  function alCambiar(evento) {
    const { name, value } = evento.target;
    setDatos({ ...datos, [name]: value });
    setErrores({ ...errores, [name]: undefined });
    setError('');
  }

  /** Valida las fotos elegidas antes de aceptarlas. */
  function alElegirArchivos(evento) {
    // evento.target.files es una FileList, no un array: la convertimos para
    // poder usar map y filter.
    const elegidos = Array.from(evento.target.files);

    const rechazados = [];
    const aceptados = [];

    for (const archivo of elegidos) {
      if (!TIPOS_PERMITIDOS.includes(archivo.type)) {
        rechazados.push(`${archivo.name} no es una imagen (jpg, png, webp o gif)`);
      } else if (archivo.size > TAMANIO_MAXIMO) {
        rechazados.push(`${archivo.name} pesa más de 5 MB`);
      } else {
        aceptados.push(archivo);
      }
    }

    setArchivos(aceptados);
    setErrores({ ...errores, imagenes: undefined });
    setError(rechazados.length > 0 ? rechazados.join('. ') + '.' : '');
  }

  function quitarArchivo(indice) {
    setArchivos(archivos.filter((_, i) => i !== indice));
  }

  /**
   * Valida los campos. Son las mismas reglas que tienen las anotaciones del
   * ProductRequest en el backend.
   */
  function validar() {
    const nuevos = {};

    if (datos.name.trim() === '') nuevos.name = 'El nombre es obligatorio';
    if (datos.description.trim() === '') nuevos.description = 'La descripción es obligatoria';

    if (datos.price === '') {
      nuevos.price = 'El precio es obligatorio';
    } else if (Number(datos.price) <= 0) {
      nuevos.price = 'El precio tiene que ser mayor a cero';
    }

    if (datos.stock === '') {
      nuevos.stock = 'El stock es obligatorio';
    } else if (Number(datos.stock) < 0 || !Number.isInteger(Number(datos.stock))) {
      nuevos.stock = 'El stock tiene que ser un número entero de 0 o más';
    }

    const descuento = Number(datos.discount === '' ? 0 : datos.discount);
    if (descuento < 0 || descuento > 100) {
      nuevos.discount = 'El descuento va de 0 a 100';
    }

    if (datos.categoryId === '') nuevos.categoryId = 'Elegí una categoría';

    // La ficha es opcional, pero si se completa tiene que tener sentido.
    const min = Number(datos.minPlayers);
    const max = Number(datos.maxPlayers);

    if (datos.minPlayers !== '' && min < 1)
      nuevos.minPlayers = 'Tiene que ser 1 o más';

    if (datos.maxPlayers !== '' && max < 1)
      nuevos.maxPlayers = 'Tiene que ser 1 o más';

    if (datos.minPlayers !== '' && datos.maxPlayers !== '' && min > max)
      nuevos.maxPlayers = 'El máximo no puede ser menor que el mínimo';

    if (datos.durationMinutes !== '' && Number(datos.durationMinutes) < 1)
      nuevos.durationMinutes = 'Tiene que ser de al menos 1 minuto';

    if (datos.minAge !== '' && Number(datos.minAge) < 0)
      nuevos.minAge = 'La edad no puede ser negativa';

    // Al publicar hace falta al menos una foto. Al editar, si no elige fotos
    // nuevas, se quedan las que ya tenía.
    if (!esEdicion && archivos.length === 0) {
      nuevos.imagenes = 'El producto tiene que tener al menos una foto';
    }

    setErrores(nuevos);
    return Object.keys(nuevos).length === 0;
  }

  async function enviar(evento) {
    evento.preventDefault();

    if (!validar()) return;

    setError('');

    const cuerpo = {
      name: datos.name.trim(),
      description: datos.description.trim(),
      price: datos.price,
      stock: datos.stock,
      discount: datos.discount === '' ? 0 : datos.discount,
      categoryId: datos.categoryId,
      imagenes: archivos,
      ficha: {
        minPlayers: datos.minPlayers,
        maxPlayers: datos.maxPlayers,
        durationMinutes: datos.durationMinutes,
        minAge: datos.minAge,
        howToPlay: datos.howToPlay.trim(),
      },
    };

    try {
      if (esEdicion) {
        await dispatch(editarProducto({ id, datos: cuerpo })).unwrap();
        dispatch(avisar('exito', 'Guardamos los cambios del producto.'));
      } else {
        await dispatch(crearProducto(cuerpo)).unwrap();
        dispatch(avisar('exito', 'Publicamos el producto en el catálogo.'));
      }

      navegar('/admin/productos');
    } catch (e) {
      setError(e.message);
    }
  }

  function claseCampo(campo) {
    return `campo ${errores[campo] ? 'campo-invalido' : ''}`;
  }

  if (cargando) {
    return (
      <div className="contenedor">
        <Cargando texto="Cargando el producto..." />
      </div>
    );
  }

  // Cuánto saldría el producto con el descuento puesto, para que la tienda vea
  // el resultado sin tener que guardar primero. Es la misma cuenta que hace
  // getFinalPrice() en el backend.
  const precioFinal =
    datos.price !== '' && Number(datos.price) > 0
      ? (Number(datos.price) * (100 - Number(datos.discount || 0))) / 100
      : null;

  return (
    <div className="contenedor">
      <nav className="migas">
        <Link to="/admin/productos">Productos</Link>
        <span aria-hidden="true">/</span>
        <span className="texto-gris">{esEdicion ? `Editar #${id}` : 'Publicar producto'}</span>
      </nav>

      <div className="encabezado-pagina">
        <div>
          <h1>{esEdicion ? 'Editar producto' : 'Publicar producto'}</h1>
          <p>
            {esEdicion
              ? 'Cambiá lo que necesites y guardá. Las fotos solo se reemplazan si subís nuevas.'
              : 'Cargá el juego con su descripción, categoría, precio y al menos una foto.'}
          </p>
        </div>
      </div>

      <Aviso tipo="error" alCerrar={() => setError('')}>
        {error}
      </Aviso>

      {categorias.length === 0 && (
        <Aviso tipo="info">
          Todavía no hay categorías cargadas, y un producto necesita una.{' '}
          <Link to="/admin/categorias">Creá la primera categoría</Link> y volvé.
        </Aviso>
      )}

      <form className="panel formulario-producto" onSubmit={enviar} noValidate>
        <div className={claseCampo('name')}>
          <label htmlFor="name">Nombre del juego</label>
          <input
            id="name"
            name="name"
            type="text"
            value={datos.name}
            onChange={alCambiar}
            placeholder="Catan"
          />
          {errores.name && <p className="error-campo">{errores.name}</p>}
        </div>

        <div className={claseCampo('description')}>
          <label htmlFor="description">Descripción</label>
          <textarea
            id="description"
            name="description"
            value={datos.description}
            onChange={alCambiar}
            placeholder="De qué se trata, para cuántos jugadores, cuánto dura una partida..."
          />
          {errores.description && <p className="error-campo">{errores.description}</p>}
        </div>

        <div className={claseCampo('categoryId')}>
          <label htmlFor="categoryId">Categoría</label>
          <select
            id="categoryId"
            name="categoryId"
            value={datos.categoryId}
            onChange={alCambiar}
          >
            <option value="">Elegí una categoría</option>
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.description}
              </option>
            ))}
          </select>
          {errores.categoryId && <p className="error-campo">{errores.categoryId}</p>}
        </div>

        <div className="fila-campos">
          <div className={claseCampo('price')}>
            <label htmlFor="price">Precio de lista</label>
            <input
              id="price"
              name="price"
              type="number"
              min="0.01"
              step="0.01"
              value={datos.price}
              onChange={alCambiar}
              placeholder="0.00"
            />
            {errores.price && <p className="error-campo">{errores.price}</p>}
          </div>

          <div className={claseCampo('stock')}>
            <label htmlFor="stock">Stock</label>
            <input
              id="stock"
              name="stock"
              type="number"
              min="0"
              step="1"
              value={datos.stock}
              onChange={alCambiar}
              placeholder="0"
            />
            {errores.stock ? (
              <p className="error-campo">{errores.stock}</p>
            ) : (
              <p className="ayuda">Con stock 0 el juego aparece como agotado</p>
            )}
          </div>
        </div>

        <div className={claseCampo('discount')}>
          <label htmlFor="discount">Descuento (%)</label>
          <input
            id="discount"
            name="discount"
            type="number"
            min="0"
            max="100"
            step="1"
            value={datos.discount}
            onChange={alCambiar}
          />
          {errores.discount ? (
            <p className="error-campo">{errores.discount}</p>
          ) : (
            precioFinal != null && (
              <p className="ayuda">
                Se publica a <strong>{precio(precioFinal)}</strong>
                {Number(datos.discount) > 0 && ` (${datos.discount}% menos)`}
              </p>
            )
          )}
        </div>

        {/* ---------------- Ficha del juego ---------------- */}
        <fieldset className="ficha-campos">
          <legend>
            Ficha del juego <span className="texto-gris">(opcional)</span>
          </legend>
          <p className="ayuda" style={{ marginTop: 0 }}>
            Es lo que se muestra en la página del juego: para cuántos es, cuánto dura y
            cómo se juega.
          </p>

          <div className="fila-campos">
            <div className={claseCampo('minPlayers')}>
              <label htmlFor="minPlayers">Jugadores (mínimo)</label>
              <input
                id="minPlayers"
                name="minPlayers"
                type="number"
                min="1"
                value={datos.minPlayers}
                onChange={alCambiar}
              />
              {errores.minPlayers && <p className="error-campo">{errores.minPlayers}</p>}
            </div>

            <div className={claseCampo('maxPlayers')}>
              <label htmlFor="maxPlayers">Jugadores (máximo)</label>
              <input
                id="maxPlayers"
                name="maxPlayers"
                type="number"
                min="1"
                value={datos.maxPlayers}
                onChange={alCambiar}
              />
              {errores.maxPlayers && <p className="error-campo">{errores.maxPlayers}</p>}
            </div>
          </div>

          <div className="fila-campos">
            <div className={claseCampo('durationMinutes')}>
              <label htmlFor="durationMinutes">Duración (minutos)</label>
              <input
                id="durationMinutes"
                name="durationMinutes"
                type="number"
                min="1"
                value={datos.durationMinutes}
                onChange={alCambiar}
              />
              {errores.durationMinutes && (
                <p className="error-campo">{errores.durationMinutes}</p>
              )}
            </div>

            <div className={claseCampo('minAge')}>
              <label htmlFor="minAge">Edad desde</label>
              <input
                id="minAge"
                name="minAge"
                type="number"
                min="0"
                value={datos.minAge}
                onChange={alCambiar}
              />
              {errores.minAge && <p className="error-campo">{errores.minAge}</p>}
            </div>
          </div>

          <div className="campo">
            <label htmlFor="howToPlay">Cómo se juega</label>
            <textarea
              id="howToPlay"
              name="howToPlay"
              value={datos.howToPlay}
              onChange={alCambiar}
              placeholder="En tu turno... Gana el que..."
              style={{ minHeight: 140 }}
            />
            <p className="ayuda">
              Un par de párrafos explicando el turno y cómo se gana.
            </p>
          </div>
        </fieldset>

        {/* ---------------- Las fotos ---------------- */}
        <div className={claseCampo('imagenes')}>
          <label htmlFor="imagenes">
            Fotos del producto {esEdicion && <span className="texto-gris">(opcional)</span>}
          </label>
          <input
            id="imagenes"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            onChange={alElegirArchivos}
          />
          {errores.imagenes ? (
            <p className="error-campo">{errores.imagenes}</p>
          ) : (
            <p className="ayuda">
              Podés elegir varias a la vez. Hasta 5 MB cada una.
              {esEdicion && ' Si subís fotos nuevas, reemplazan a todas las actuales.'}
            </p>
          )}
        </div>

        {/* Las fotos que ya tenía el producto */}
        {esEdicion && imagenesActuales.length > 0 && archivos.length === 0 && (
          <div className="campo">
            <label>Fotos actuales</label>
            <div className="galeria-chica">
              {imagenesActuales.map((imagen, indice) => (
                <div key={indice} className="galeria-item">
                  <img src={imagenBase64(imagen)} alt="" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Las fotos nuevas que acaba de elegir */}
        {previsualizaciones.length > 0 && (
          <div className="campo">
            <label>
              {esEdicion ? 'Fotos nuevas (reemplazan a las actuales)' : 'Fotos elegidas'}
            </label>
            <div className="galeria-chica">
              {previsualizaciones.map((url, indice) => (
                <div key={url} className="galeria-item">
                  <img src={url} alt="" />
                  <button
                    type="button"
                    className="galeria-quitar"
                    onClick={() => quitarArchivo(indice)}
                    aria-label="Quitar esta foto"
                  >
                    {'✕'}
                  </button>
                  {indice === 0 && <span className="galeria-principal">Principal</span>}
                </div>
              ))}
            </div>
            <p className="ayuda">
              La primera foto es la que se ve en el catálogo y en el carrito.
            </p>
          </div>
        )}

        <div className="formulario-acciones">
          <Link to="/admin/productos" className="boton boton-borde">
            Cancelar
          </Link>
          <button
            type="submit"
            className="boton"
            disabled={enviando || categorias.length === 0}
          >
            {enviando
              ? 'Guardando...'
              : esEdicion
                ? 'Guardar cambios'
                : 'Publicar en el catálogo'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default FormularioProducto;
