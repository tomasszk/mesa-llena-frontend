/* ==========================================================================
   App: el componente padre de toda la aplicación
   --------------------------------------------------------------------------
   En la segunda entrega App guardaba en useState el usuario, el carrito y los
   avisos, y se los pasaba por props a cada vista. En la tercera ese estado
   compartido se mudó a Redux (src/store/): cada componente lee lo que necesita
   con useSelector y despacha acciones con useDispatch. Ya no hay que pasar
   nada de mano en mano.

   Lo que queda acá:
   - las rutas,
   - tres efectos que son de toda la aplicación: cargar el carrito cuando
     entra un comprador, reaccionar cuando vence la sesión, y cerrar solo el
     cartelito de aviso.
   ========================================================================== */

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Route, Routes, useNavigate } from 'react-router-dom';

import Navbar from './components/Navbar';
import Pie from './components/Pie';
import RutaProtegida from './components/RutaProtegida';

import Catalogo from './views/Catalogo';
import DetalleProducto from './views/DetalleProducto';
import Ingresar from './views/Ingresar';
import Registro from './views/Registro';
import Carrito from './views/Carrito';
import Pagar from './views/Pagar';
import MisCompras from './views/MisCompras';
import DetalleCompra from './views/DetalleCompra';
import NoEncontrado from './views/NoEncontrado';
import AdminProductos from './views/admin/AdminProductos';
import AdminProductosBaja from './views/admin/AdminProductosBaja';
import FormularioProducto from './views/admin/FormularioProducto';
import AdminCategorias from './views/admin/AdminCategorias';
import AdminUsuarios from './views/admin/AdminUsuarios';

import { EVENTO_SESION_EXPIRADA } from './api/cliente';
import { sesionCerrada } from './store/authSlice';
import { cargarCarrito } from './store/carritoSlice';
import { avisar, cerrarAviso } from './store/avisosSlice';

function App() {
  const usuario = useSelector((state) => state.auth.usuario);
  const aviso = useSelector((state) => state.avisos.actual);
  const dispatch = useDispatch();
  const navegar = useNavigate();

  /* ------------------------------------------------------------------
     Cuando entra un comprador, pedimos su carrito (para el contador del
     navbar). Solo los compradores tienen carrito: el backend le responde
     403 al ADMIN porque la tienda vende, no compra. Al cerrar sesión, el
     carritoSlice se limpia solo (escucha la acción sesionCerrada).
     ------------------------------------------------------------------ */
  const esComprador = usuario?.role === 'USER';
  useEffect(() => {
    if (!esComprador) return;

    // Si cierra la sesión antes de que llegue, cancelamos el pedido.
    const pedido = dispatch(cargarCarrito());
    return () => pedido.abort();
  }, [esComprador, dispatch]);

  /* ------------------------------------------------------------------
     El token vence a las 24 horas. Cuando el cliente HTTP recibe un 401
     avisa con un evento; acá despachamos la acción de sesión cerrada y
     mandamos al login, una sola vez para toda la aplicación.
     ------------------------------------------------------------------ */
  useEffect(() => {
    function alExpirarSesion() {
      dispatch(sesionCerrada());
      dispatch(avisar('info', 'Tu sesión venció. Volvé a ingresar.'));
      navegar('/ingresar');
    }

    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirarSesion);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirarSesion);
  }, [dispatch, navegar]);

  /* ------------------------------------------------------------------
     El cartelito flotante se cierra solo a los 4 segundos. Si aparece otro
     aviso antes, la limpieza del efecto cancela el temporizador anterior.
     ------------------------------------------------------------------ */
  useEffect(() => {
    if (!aviso) return;

    const temporizador = setTimeout(() => dispatch(cerrarAviso()), 4000);
    return () => clearTimeout(temporizador);
  }, [aviso, dispatch]);

  return (
    <div className="pagina">
      <Navbar />

      <main>
        <Routes>
          {/* ---------------- Público ---------------- */}
          <Route path="/" element={<Catalogo />} />
          <Route path="/productos/:id" element={<DetalleProducto />} />
          <Route path="/ingresar" element={<Ingresar />} />
          <Route path="/registro" element={<Registro />} />

          {/* ---------------- Solo compradores (USER) ---------------- */}
          <Route
            path="/carrito"
            element={
              <RutaProtegida rol="USER">
                <Carrito />
              </RutaProtegida>
            }
          />
          <Route
            path="/pagar"
            element={
              <RutaProtegida rol="USER">
                <Pagar />
              </RutaProtegida>
            }
          />
          <Route
            path="/mis-compras"
            element={
              <RutaProtegida rol="USER">
                <MisCompras />
              </RutaProtegida>
            }
          />
          <Route
            path="/mis-compras/:id"
            element={
              <RutaProtegida rol="USER">
                <DetalleCompra />
              </RutaProtegida>
            }
          />

          {/* ---------------- Solo la tienda (ADMIN) ---------------- */}
          <Route
            path="/admin/productos"
            element={
              <RutaProtegida rol="ADMIN">
                <AdminProductos />
              </RutaProtegida>
            }
          />
          <Route
            path="/admin/productos/baja"
            element={
              <RutaProtegida rol="ADMIN">
                <AdminProductosBaja />
              </RutaProtegida>
            }
          />
          <Route
            path="/admin/productos/nuevo"
            element={
              <RutaProtegida rol="ADMIN">
                <FormularioProducto />
              </RutaProtegida>
            }
          />
          <Route
            path="/admin/productos/:id/editar"
            element={
              <RutaProtegida rol="ADMIN">
                <FormularioProducto />
              </RutaProtegida>
            }
          />
          <Route
            path="/admin/categorias"
            element={
              <RutaProtegida rol="ADMIN">
                <AdminCategorias />
              </RutaProtegida>
            }
          />
          <Route
            path="/admin/usuarios"
            element={
              <RutaProtegida rol="ADMIN">
                <AdminUsuarios />
              </RutaProtegida>
            }
          />

          {/* Cualquier dirección que no exista cae acá */}
          <Route path="*" element={<NoEncontrado />} />
        </Routes>
      </main>

      <Pie />

      {/* El cartelito flotante de confirmación / error */}
      {aviso && (
        <div key={aviso.clave} className={`flotante flotante-${aviso.tipo}`} role="status">
          {aviso.texto}
        </div>
      )}
    </div>
  );
}

export default App;
