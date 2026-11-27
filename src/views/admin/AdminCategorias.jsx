/* ==========================================================================
   Panel de la tienda: categorías
   --------------------------------------------------------------------------
   Las categorías las define la tienda: son las que después usa el filtro del
   catálogo y las que se eligen al publicar un producto.

   El backend no tiene endpoint para modificar ni borrar una categoría, y tiene
   sentido: si se borrara una categoría que ya tiene productos, esos productos
   quedarían huérfanos. Así que desde acá se listan y se crean nuevas.

   La lista llega por props desde App, que la pide una sola vez para toda la
   aplicación. Al crear una, se la avisamos a App (alCrear) y aparece en el
   catálogo y en el pie sin volver a pedir todas.
   ========================================================================== */

import { useState } from 'react';
import Aviso from '../../components/Aviso';
import Cargando from '../../components/Cargando';
import Vacio from '../../components/Vacio';
import { crearCategoria } from '../../api/categorias';

function AdminCategorias({ categorias, cargando, errorDeCarga, alCrear, avisar }) {
  const [descripcion, setDescripcion] = useState('');

  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function crear(evento) {
    evento.preventDefault();

    const texto = descripcion.trim();

    if (texto === '') {
      setError('Escribí el nombre de la categoría.');
      return;
    }

    // El backend rechaza las categorías repetidas con una excepción propia.
    // Lo chequeamos acá también para avisar sin tener que ir y volver.
    const repetida = categorias.some(
      (categoria) => categoria.description.toLowerCase() === texto.toLowerCase(),
    );

    if (repetida) {
      setError(`Ya existe la categoría "${texto}".`);
      return;
    }

    setEnviando(true);
    setError('');

    try {
      const nueva = await crearCategoria(texto);
      alCrear(nueva);
      setDescripcion('');
      avisar('exito', `Creaste la categoría ${nueva.description}.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="contenedor">
      <div className="encabezado-pagina">
        <div>
          <h1>Categorías</h1>
          <p>Con estas categorías se clasifican los juegos del catálogo.</p>
        </div>
      </div>

      <Aviso tipo="error">{errorDeCarga}</Aviso>

      <Aviso tipo="error" alCerrar={() => setError('')}>
        {error}
      </Aviso>

      <div className="dos-columnas">
        <form className="panel" onSubmit={crear}>
          <h2>Nueva categoría</h2>

          <div className="campo">
            <label htmlFor="descripcion">Nombre</label>
            <input
              id="descripcion"
              type="text"
              value={descripcion}
              onChange={(e) => {
                setDescripcion(e.target.value);
                setError('');
              }}
              placeholder="Estrategia, Familiares, Party..."
            />
          </div>

          <button
            type="submit"
            className="boton boton-ancho"
            disabled={enviando || descripcion.trim() === ''}
          >
            {enviando ? 'Creando...' : 'Crear categoría'}
          </button>
        </form>

        <div className="panel">
          <h2>
            Categorías existentes{' '}
            <span className="texto-gris texto-chico">({categorias.length})</span>
          </h2>

          {cargando ? (
            <Cargando texto="Cargando categorías..." />
          ) : categorias.length === 0 ? (
            <Vacio icono={'\u{1F3F7}'} titulo="Todavía no hay categorías">
              Creá la primera con el formulario de al lado.
            </Vacio>
          ) : (
            <ul className="lista-categorias">
              {categorias.map((categoria) => (
                <li key={categoria.id}>
                  <span className="etiqueta etiqueta-categoria">{categoria.description}</span>
                  <span className="texto-chico texto-gris">#{categoria.id}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminCategorias;
