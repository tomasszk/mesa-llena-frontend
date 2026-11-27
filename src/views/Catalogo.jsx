/* ==========================================================================
   Catálogo (home)
   --------------------------------------------------------------------------
   Es la vista pública: se puede mirar sin tener cuenta, igual que en cualquier
   e-commerce. Para comprar sí hace falta loguearse.

   Cubre del enunciado:
   - "Visualización de productos disponibles con fotografía y precio".
   - "Búsqueda y filtrado de productos por categoría, precio, etc."
   - "Opción para añadir productos al carrito".

   Con Redux:
   - Los productos y las categorías vienen del store (productosSlice y
     categoriasSlice). La vista despacha los thunks y lee lista, cargando y
     error con useSelector.
   - Los filtros, el orden, la página y la vista (grilla o lista) siguen en
     useState: son de esta pantalla nada más, ningún otro componente los usa.
   ========================================================================== */

import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import ChipsCategorias from '../components/ChipsCategorias';
import Filtros from '../components/Filtros';
import TarjetaProducto from '../components/TarjetaProducto';
import Paginador from '../components/Paginador';
import Aviso from '../components/Aviso';
import TarjetaEsqueleto from '../components/TarjetaEsqueleto';
import Vacio from '../components/Vacio';
import Icono from '../components/Icono';
import fotoPortada from '../assets/portada.jpg';
import { cargarProductos } from '../store/productosSlice';
import { cargarCategorias } from '../store/categoriasSlice';
import useAgregarAlCarrito from '../hooks/useAgregarAlCarrito';

const POR_PAGINA = 12;

// Cuántas tarjetas "fantasma" mostramos mientras carga.
const ESQUELETOS = 8;

/** Las opciones del "Ordenar por". El value es lo que entiende el backend. */
const ORDENES = [
  { value: '', texto: 'Más relevantes' },
  { value: 'priceAsc', texto: 'Menor precio' },
  { value: 'priceDesc', texto: 'Mayor precio' },
  { value: 'nameAsc', texto: 'Nombre (A-Z)' },
];

const SIN_FILTROS = {
  search: '',
  minPrice: '',
  maxPrice: '',
  onlyAvailable: false,
};

function Catalogo() {
  // --- Lo que viene del store de Redux ---
  const usuario = useSelector((state) => state.auth.usuario);
  const categorias = useSelector((state) => state.categorias.lista);
  const {
    lista: productos,
    totalPaginas,
    totalElementos: totalProductos,
    cargando,
    error,
  } = useSelector((state) => state.productos);

  const dispatch = useDispatch();
  const agregarAlCarrito = useAgregarAlCarrito();

  // --- Qué le pedimos al backend ---
  /*
   * La categoría elegida vive en la URL y no en un useState.
   *
   * Es el filtro que más se usa, y teniéndolo en la dirección pasan tres
   * cosas que con un estado común no: se puede compartir o guardar el link de
   * una categoría, el botón de atrás del navegador funciona como uno espera,
   * y otras pantallas pueden linkear directo a una categoría (lo hace la miga
   * de pan del detalle del producto).
   */
  const [parametros, setParametros] = useSearchParams();
  const categoriaId = parametros.get('categoria') ?? '';

  const [filtros, setFiltros] = useState(SIN_FILTROS);
  const [orden, setOrden] = useState('');
  const [pagina, setPagina] = useState(0);

  // Cómo se muestran los resultados: en grilla o en lista. Es solo de la
  // vista, no cambia lo que se le pide al backend.
  const [vista, setVista] = useState('grilla');

  // Cuál producto se está agregando, para deshabilitar solo ese botón.
  const [agregandoId, setAgregandoId] = useState(null);

  /* ------------------------------------------------------------------
     Las categorías: si ya están en el store no se vuelven a pedir. Si
     fallan, el catálogo igual funciona; simplemente no se ven los chips.
     ------------------------------------------------------------------ */
  useEffect(() => {
    dispatch(cargarCategorias());
  }, [dispatch]);

  /* ------------------------------------------------------------------
     Los productos se vuelven a pedir cada vez que cambia algún filtro, el
     orden o la página. Eso es lo que dice el array de dependencias.

     dispatch devuelve la promesa del thunk, y esa promesa tiene abort().
     La limpieza del efecto la cancela: si el usuario cambia el filtro dos
     veces rápido, el pedido viejo se descarta y su respuesta nunca pisa a
     la nueva (el slice ignora los pedidos cancelados).
     ------------------------------------------------------------------ */
  useEffect(() => {
    const pedido = dispatch(
      cargarProductos({
        ...filtros,
        categoryId: categoriaId,
        sort: orden,
        page: pagina,
        size: POR_PAGINA,
      }),
    );
    return () => pedido.abort();
  }, [dispatch, filtros, categoriaId, orden, pagina]);

  /** Al cambiar cualquier filtro volvemos a la primera página. */
  function aplicarFiltros(filtrosNuevos) {
    setFiltros(filtrosNuevos);
    setPagina(0);
  }

  /** El orden lo resuelve el backend, así ordena todo el catálogo y no solo esta página. */
  function cambiarOrden(evento) {
    setOrden(evento.target.value);
    setPagina(0);
  }

  function elegirCategoria(id) {
    // replace: true para no llenar el historial con un paso por cada chip que
    // el usuario toca mientras curiosea.
    setParametros(id ? { categoria: id } : {}, { replace: true });
    setPagina(0);
  }

  function cambiarPagina(paginaNueva) {
    setPagina(paginaNueva);
    // Al cambiar de página subimos la pantalla, si no el usuario queda
    // mirando el medio de la lista nueva.
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * Agregar al carrito. El trabajo lo hace el hook useAgregarAlCarrito (que
   * despacha el thunk del carritoSlice); acá solo marcamos qué botón está
   * ocupado mientras va y vuelve la request.
   */
  async function agregar(producto) {
    setAgregandoId(producto.id);
    await agregarAlCarrito(producto);
    setAgregandoId(null);
  }

  /**
   * Si la cuenta no puede comprar, por qué. Devuelve null cuando sí puede,
   * así la tarjeta no muestra ningún aviso.
   *   - Sin sesión       -> le falta una cuenta.
   *   - Cuenta de tienda -> /carts pide el rol USER, la tienda no compra.
   */
  const motivoNoPuedeComprar = !usuario
    ? 'Necesitás una cuenta para comprar'
    : usuario.role !== 'USER'
      ? 'La cuenta de la tienda no compra'
      : null;

  const nombreCategoria = categorias.find((c) => String(c.id) === categoriaId)?.description;

  return (
    <div className="contenedor">
      <section className="portada">
        <div className="portada-texto">
          <span className="portada-sello">Juegos de mesa</span>
          <h1>
            Que no quede nadie
            <br />
            afuera de la mesa
          </h1>
          <p>
            Estrategia, familiares, party games y clásicos de toda la vida. Elegí el tuyo y
            armá la próxima partida.
          </p>
          {/* Un ancla común: baja hasta los resultados sin JavaScript */}
          <a href="#resultados" className="boton boton-secundario boton-grande portada-boton">
            <Icono nombre="bolsa" />
            Explorá el catálogo
            <Icono nombre="flecha" />
          </a>
        </div>

        {/* La foto es decorativa: alt vacío para que el lector de pantalla la saltee */}
        <img className="portada-foto" src={fotoPortada} alt="" />
      </section>

      <ChipsCategorias
        categorias={categorias}
        elegida={categoriaId}
        alElegir={elegirCategoria}
      />

      <Filtros alAplicar={aplicarFiltros} cargando={cargando} />

      <Aviso tipo="error">{error}</Aviso>

      {/* Encabezado de los resultados: cuántos hay, el orden y la vista */}
      <div className="resultados-encabezado" id="resultados">
        <h2 className="resultados-titulo">
          {cargando || totalProductos == null
            ? 'Juegos'
            : totalProductos === 0
              ? 'Ningún juego coincide con la búsqueda'
              : `${totalProductos} ${totalProductos === 1 ? 'juego encontrado' : 'juegos encontrados'}`}
          {nombreCategoria && <span className="resultados-categoria"> en {nombreCategoria}</span>}
        </h2>

        <div className="resultados-controles">
          <label className="ordenar">
            Ordenar por:
            <select value={orden} onChange={cambiarOrden}>
              {ORDENES.map((opcion) => (
                <option key={opcion.value} value={opcion.value}>
                  {opcion.texto}
                </option>
              ))}
            </select>
          </label>

          <div className="selector-vista" role="group" aria-label="Cómo ver los juegos">
            <button
              type="button"
              className={vista === 'grilla' ? 'activo' : ''}
              onClick={() => setVista('grilla')}
              aria-pressed={vista === 'grilla'}
              aria-label="Ver en grilla"
            >
              <Icono nombre="grilla" />
            </button>
            <button
              type="button"
              className={vista === 'lista' ? 'activo' : ''}
              onClick={() => setVista('lista')}
              aria-pressed={vista === 'lista'}
              aria-label="Ver en lista"
            >
              <Icono nombre="lista" />
            </button>
          </div>
        </div>
      </div>

      {/* Los tres estados posibles: cargando, sin resultados, o la lista */}
      {/* Antes del primer pedido (lista todavía sin datos) también mostramos
          las tarjetas de carga, así no aparece un "no hay resultados" falso. */}
      {cargando || (totalProductos == null && !error) ? (
        <div className={`grilla-productos ${vista === 'lista' ? 'en-lista' : ''}`} aria-busy="true">
          <span className="solo-lector">Buscando juegos...</span>
          {Array.from({ length: ESQUELETOS }, (_, i) => (
            <TarjetaEsqueleto key={i} />
          ))}
        </div>
      ) : productos.length === 0 && !error ? (
        <Vacio icono={'\u{1F50D}'} titulo="No encontramos juegos con esos filtros">
          Probá con otra categoría, ampliá el rango de precios o limpiá la búsqueda.
        </Vacio>
      ) : (
        <>
          <div className={`grilla-productos ${vista === 'lista' ? 'en-lista' : ''}`}>
            {productos.map((producto, indice) => (
              <TarjetaProducto
                key={producto.id}
                indice={indice}
                producto={producto}
                alAgregar={agregar}
                motivoNoPuedeComprar={motivoNoPuedeComprar}
                agregando={agregandoId === producto.id}
              />
            ))}
          </div>

          <Paginador
            pagina={pagina}
            totalPaginas={totalPaginas}
            alCambiarPagina={cambiarPagina}
          />
        </>
      )}
    </div>
  );
}

export default Catalogo;
