/* ==========================================================================
   ChipsCategorias
   --------------------------------------------------------------------------
   Los botones de categoría que van arriba del catálogo.

   Antes la categoría era una opción más adentro del formulario de filtros, y
   había que desplegar un <select> y después apretar "Buscar". Como es el filtro
   que más se usa en una tienda, lo sacamos afuera: se ve de una, se elige de un
   clic y se aplica solo.

   Es un componente controlado: no guarda nada, recibe cuál está elegida y avisa
   al padre cuando cambia.
   ========================================================================== */

import Icono from './Icono';

/** El ícono de cada categoría, para que se distingan de un vistazo. */
const ICONOS = {
  Estrategia: 'estrategia',
  Familiar: 'familiar',
  Cartas: 'cartas',
  'Party games': 'party',
};

function ChipsCategorias({ categorias, elegida, alElegir }) {
  // Sin categorías no tiene sentido mostrar la barra.
  if (categorias.length === 0) return null;

  return (
    <nav className="chips" aria-label="Filtrar por categoría">
      <button
        type="button"
        className={`chip ${elegida === '' ? 'activo' : ''}`}
        onClick={() => alElegir('')}
      >
        <Icono nombre="grilla" />
        Todos los juegos
      </button>

      {categorias.map((categoria) => {
        const id = String(categoria.id);

        return (
          <button
            key={categoria.id}
            type="button"
            className={`chip ${elegida === id ? 'activo' : ''}`}
            onClick={() => alElegir(id)}
          >
            {/* Si se crea una categoría nueva, va con el dado genérico */}
            <Icono nombre={ICONOS[categoria.description] ?? 'dado'} />
            {categoria.description}
          </button>
        );
      })}
    </nav>
  );
}

export default ChipsCategorias;
