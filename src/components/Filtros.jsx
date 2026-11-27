/* ==========================================================================
   Filtros del catálogo
   --------------------------------------------------------------------------
   Junto con ChipsCategorias cubre el punto "Búsqueda y filtrado de productos
   por categoría, precio, etc." del enunciado. Acá van la búsqueda por texto,
   el rango de precios y la disponibilidad; la categoría quedó afuera, en los
   chips de arriba, porque es el filtro que más se usa.

   El filtrado lo hace el BACKEND, no el frontend: este formulario arma los
   parámetros y se los manda a GET /products, que los traduce a la query de
   JPA. No nos traemos todos los productos para filtrarlos acá, porque eso
   dejaría de funcionar en cuanto el catálogo crezca.

   El componente guarda su propio borrador en estado local y recién cuando el
   usuario aprieta "Buscar" avisa al padre. Así no mandamos una request por
   cada letra que escribe.
   ========================================================================== */

import { useState } from 'react';
import Icono from './Icono';

const FILTROS_VACIOS = {
  search: '',
  minPrice: '',
  maxPrice: '',
  onlyAvailable: false,
};

function Filtros({ alAplicar, cargando }) {
  const [borrador, setBorrador] = useState(FILTROS_VACIOS);

  /**
   * Un solo handler para todos los campos: usa el atributo name del input
   * para saber qué parte del estado tiene que cambiar. Así no escribimos
   * cuatro funciones casi iguales.
   */
  function alCambiar(evento) {
    const { name, value, type, checked } = evento.target;
    setBorrador({ ...borrador, [name]: type === 'checkbox' ? checked : value });
  }

  function buscar(evento) {
    // Sin esto el navegador recarga la página entera al mandar el formulario
    // y perdemos todo el estado de React.
    evento.preventDefault();

    // Si el usuario puso un mínimo mayor que el máximo, los damos vuelta en
    // lugar de devolverle una lista vacía sin explicación.
    const { minPrice: min, maxPrice: max } = borrador;
    const alReves = min !== '' && max !== '' && Number(min) > Number(max);

    alAplicar(alReves ? { ...borrador, minPrice: max, maxPrice: min } : borrador);
  }

  function limpiar() {
    setBorrador(FILTROS_VACIOS);
    alAplicar(FILTROS_VACIOS);
  }

  const hayFiltros =
    borrador.search !== '' ||
    borrador.minPrice !== '' ||
    borrador.maxPrice !== '' ||
    borrador.onlyAvailable;

  return (
    <form className="filtros panel" onSubmit={buscar}>
      {/* Bloque 1: búsqueda por texto */}
      <div className="filtros-bloque filtro-busqueda">
        <label htmlFor="search" className="filtros-titulo">
          <Icono nombre="buscar" />
          Buscá tu juego
        </label>
        <div className="campo-con-icono">
          <Icono nombre="buscar" tamanio={17} />
          <input
            id="search"
            name="search"
            type="search"
            placeholder="Nombre o descripción (ej. Catan, cartas, estrategia...)"
            value={borrador.search}
            onChange={alCambiar}
          />
        </div>
      </div>

      {/* Bloque 2: rango de precios */}
      <fieldset className="filtros-bloque filtros-precio">
        <legend className="filtros-titulo">
          <Icono nombre="precio" />
          Precio
        </legend>
        <div className="filtros-precio-campos">
          <label className="campo-flotante">
            <span>Desde</span>
            <input
              name="minPrice"
              type="number"
              min="0"
              step="0.01"
              placeholder="$ 0"
              value={borrador.minPrice}
              onChange={alCambiar}
            />
          </label>
          <label className="campo-flotante">
            <span>Hasta</span>
            <input
              name="maxPrice"
              type="number"
              min="0"
              step="0.01"
              placeholder="Sin límite"
              value={borrador.maxPrice}
              onChange={alCambiar}
            />
          </label>
        </div>
      </fieldset>

      {/* Bloque 3: disponibilidad y botones */}
      <div className="filtros-bloque filtros-acciones">
        {/* Es un checkbox común con otro aspecto: sigue siendo un input
            controlado por el estado, no lo dibujamos tocando el DOM. */}
        <label className="interruptor">
          <Icono nombre="caja" />
          Solo con stock
          <input
            name="onlyAvailable"
            type="checkbox"
            role="switch"
            checked={borrador.onlyAvailable}
            onChange={alCambiar}
          />
          <span className="interruptor-pista" aria-hidden="true" />
        </label>

        <div className="filtros-botones">
          {hayFiltros && (
            <button type="button" className="boton boton-borde" onClick={limpiar}>
              Limpiar
            </button>
          )}
          <button type="submit" className="boton boton-grande" disabled={cargando}>
            <Icono nombre="buscar" />
            {cargando ? 'Buscando...' : 'Buscar'}
          </button>
        </div>
      </div>
    </form>
  );
}

export default Filtros;
