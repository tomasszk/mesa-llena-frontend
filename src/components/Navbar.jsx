/* ==========================================================================
   Navbar
   --------------------------------------------------------------------------
   La barra de arriba cambia según quién esté mirando:

   - Visitante sin cuenta -> solo el catálogo, más "Ingresar" y "Crear cuenta".
   - Comprador (USER)     -> catálogo, carrito con el contador y "Mis compras".
   - Tienda (ADMIN)       -> catálogo y el panel de administración.

   El ADMIN no ve el carrito a propósito: en el backend /carts y /orders piden
   el rol USER, porque la tienda vende, no compra. Si le mostráramos el carrito,
   el botón le daría un 403.
   ========================================================================== */

import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Logo from './Logo';
import Icono from './Icono';
import { unidadesEnCarrito } from '../formato';

function Navbar({ usuario, carrito, alCerrarSesion }) {
  // Estado local del menú desplegable en pantallas chicas.
  const [menuAbierto, setMenuAbierto] = useState(false);
  const navegar = useNavigate();

  const esAdmin = usuario?.role === 'ADMIN';
  const esComprador = usuario?.role === 'USER';
  const unidades = unidadesEnCarrito(carrito);

  function cerrarMenu() {
    setMenuAbierto(false);
  }

  /*
   * Cerrar sesión, en dos pasos: primero vamos al catálogo y recién cuando
   * la página ya cambió se borra la sesión.
   *
   * Si la borráramos en el mismo momento y el usuario estuviera en una vista
   * protegida (Mis compras, por ejemplo), esa vista llegaría a dibujarse un
   * instante sin sesión y RutaProtegida lo mandaría al login en vez de al
   * catálogo. Por eso "saliendo" queda marcado y el efecto de abajo cierra la
   * sesión cuando la ubicación ya es "/".
   */
  const [saliendo, setSaliendo] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!saliendo || pathname !== '/') return;

    alCerrarSesion();
    setSaliendo(false);
  }, [saliendo, pathname, alCerrarSesion]);

  function salir() {
    cerrarMenu();
    setSaliendo(true);
    navegar('/');
  }

  return (
    <header className="navbar">
      <div className="contenedor navbar-interior">
        <Link to="/" className="navbar-logo" onClick={cerrarMenu}>
          <Logo />
        </Link>

        {/* Botón del menú: solo se ve en pantallas chicas (ver App.css) */}
        <button
          type="button"
          className="navbar-hamburguesa"
          onClick={() => setMenuAbierto(!menuAbierto)}
          aria-expanded={menuAbierto}
          aria-label="Abrir menú"
        >
          {menuAbierto ? '✕' : '☰'}
        </button>

        <nav className={`navbar-menu ${menuAbierto ? 'abierto' : ''}`}>
          <NavLink to="/" className="navbar-link" onClick={cerrarMenu} end>
            Catálogo
          </NavLink>

          {esComprador && (
            <>
              <NavLink to="/mis-compras" className="navbar-link" onClick={cerrarMenu}>
                Mis compras
              </NavLink>
              <NavLink
                to="/carrito"
                className="navbar-link navbar-carrito"
                onClick={cerrarMenu}
                aria-label={`Carrito, ${unidades} ${unidades === 1 ? 'unidad' : 'unidades'}`}
              >
                <Icono nombre="carrito" tamanio={24} />
                <span className="navbar-carrito-texto">Carrito</span>
                {/* La key cambia con la cantidad: React vuelve a crear el
                    contador y la animación de "salto" se repite sola. */}
                <span key={unidades} className="navbar-contador salta">
                  {unidades}
                </span>
              </NavLink>
            </>
          )}

          {esAdmin && (
            <>
              <NavLink to="/admin/productos" className="navbar-link" onClick={cerrarMenu}>
                Productos
              </NavLink>
              <NavLink to="/admin/categorias" className="navbar-link" onClick={cerrarMenu}>
                Categorías
              </NavLink>
              <NavLink to="/admin/usuarios" className="navbar-link" onClick={cerrarMenu}>
                Usuarios
              </NavLink>
            </>
          )}

          <div className="navbar-sesion">
            {usuario ? (
              <>
                <span className="navbar-usuario">
                  {usuario.username}
                  <span className={`etiqueta ${esAdmin ? 'etiqueta-admin' : 'etiqueta-user'}`}>
                    {esAdmin ? 'Tienda' : 'Comprador'}
                  </span>
                </span>
                <button type="button" className="boton boton-borde boton-chico" onClick={salir}>
                  Salir
                </button>
              </>
            ) : (
              <>
                <Link to="/ingresar" className="boton boton-borde boton-chico" onClick={cerrarMenu}>
                  Ingresar
                </Link>
                <Link to="/registro" className="boton boton-chico" onClick={cerrarMenu}>
                  Crear cuenta
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
