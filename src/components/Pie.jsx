/* ==========================================================================
   Pie de página
   --------------------------------------------------------------------------
   Todos los links llevan a pantallas que existen de verdad: las categorías
   salen del backend (las mismas que los chips del catálogo) y los accesos de
   "Tu cuenta" cambian según quién esté logueado, igual que el navbar.
   ========================================================================== */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';
import { obtenerCategorias } from '../api/categorias';

function Pie({ usuario }) {
  const [categorias, setCategorias] = useState([]);

  // Se piden una sola vez. Si fallan, el pie se muestra igual sin esa columna.
  useEffect(() => {
    obtenerCategorias()
      .then((pagina) => setCategorias(pagina.content ?? []))
      .catch(() => setCategorias([]));
  }, []);

  const esAdmin = usuario?.role === 'ADMIN';
  const esComprador = usuario?.role === 'USER';

  return (
    <footer className="pie">
      <div className="contenedor pie-interior">
        <div className="pie-marca">
          <Logo tamanio={36} />
          <p>Juegos de mesa para jugar en serio.</p>
        </div>

        <nav className="pie-columna" aria-label="Catálogo">
          <h3>Catálogo</h3>
          <Link to="/">Todos los juegos</Link>
        </nav>

        {categorias.length > 0 && (
          <nav className="pie-columna" aria-label="Categorías">
            <h3>Categorías</h3>
            {categorias.map((categoria) => (
              <Link key={categoria.id} to={`/?categoria=${categoria.id}`}>
                {categoria.description}
              </Link>
            ))}
          </nav>
        )}

        <nav className="pie-columna" aria-label="Tu cuenta">
          <h3>Tu cuenta</h3>
          {esComprador && (
            <>
              <Link to="/carrito">Carrito</Link>
              <Link to="/mis-compras">Mis compras</Link>
            </>
          )}
          {esAdmin && (
            <>
              <Link to="/admin/productos">Productos</Link>
              <Link to="/admin/categorias">Categorías</Link>
              <Link to="/admin/usuarios">Usuarios</Link>
            </>
          )}
          {!usuario && (
            <>
              <Link to="/ingresar">Ingresar</Link>
              <Link to="/registro">Crear cuenta</Link>
            </>
          )}
        </nav>
      </div>
    </footer>
  );
}

export default Pie;
