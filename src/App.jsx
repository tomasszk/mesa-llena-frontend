/* ==========================================================================
   App: el componente padre de toda la aplicación
   --------------------------------------------------------------------------
   Acá viven las dos cosas que necesitan varias vistas a la vez:

   - usuario: quién está logueado y con qué rol.
   - carrito: el carrito del comprador, para que el contador del navbar y la
     vista del carrito muestren siempre lo mismo.
   - categorias: las usan el catálogo, el pie de página y el panel de la
     tienda. Se piden una sola vez acá; antes cada una las pedía por su
     cuenta, y al abrir el home salían dos requests iguales (chips y pie).

   Las vistas no guardan estas dos cosas por su cuenta: las reciben por props
   desde acá. Ese es el flujo unidireccional de React, el componente padre
   manda los datos hacia abajo y los hijos avisan hacia arriba cuando pasa algo.

   El estado compartido se mantiene centralizado acá para evitar duplicarlo entre
   vistas y mantener un flujo de datos claro y predecible.
   ========================================================================== */

import { useCallback, useEffect, useState } from 'react';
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
import { borrarSesion, guardarSesion, leerUsuario } from './api/sesion';
import { agregarAlCarrito, obtenerCarrito } from './api/carrito';
import { obtenerCategorias } from './api/categorias';

function App() {
  /**
   * El estado del usuario arranca leyendo localStorage.
   * Le pasamos la función (sin paréntesis) en lugar del resultado para que
   * React la ejecute una sola vez, en el primer render, y no en cada uno.
   *
   * Esto es lo que hace que la sesión sobreviva a un F5.
   */
  const [usuario, setUsuario] = useState(leerUsuario);

  const [carrito, setCarrito] = useState(null);

  // El estado de la carga del carrito también vive acá, no en la vista. Si lo
  // manejara la vista, el carrito se pediría dos veces al entrar: una la pide
  // App para el contador del navbar y otra la vista para mostrarlo.
  const [cargandoCarrito, setCargandoCarrito] = useState(false);
  const [errorCarrito, setErrorCarrito] = useState('');

  const [categorias, setCategorias] = useState([]);
  const [cargandoCategorias, setCargandoCategorias] = useState(true);
  const [errorCategorias, setErrorCategorias] = useState('');

  // Cartelito flotante para confirmarle al usuario lo que acaba de pasar.
  const [aviso, setAviso] = useState(null);

  const navegar = useNavigate();

  /** Muestra el cartelito flotante. tipo: 'exito' | 'error' | 'info' */
  const avisar = useCallback((tipo, texto) => {
    // Le ponemos la hora como clave para que, si el usuario agrega dos veces
    // el mismo producto, React vuelva a montar el cartel y se reinicie la
    // animación en vez de dejarlo quieto.
    setAviso({ tipo, texto, clave: Date.now() });
  }, []);

  /* ------------------------------------------------------------------
     El cartelito flotante se cierra solo a los 4 segundos.
     El return del useEffect es la limpieza: si aparece otro aviso antes de
     que se cumpla el tiempo, cancelamos el temporizador anterior para que no
     cierre el aviso nuevo.
     ------------------------------------------------------------------ */
  useEffect(() => {
    if (!aviso) return;

    const temporizador = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  /* ------------------------------------------------------------------
     Cada vez que cambia el usuario, recalculamos el carrito.
     Solo los compradores tienen carrito: el backend le responde 403 al ADMIN
     porque la tienda vende, no compra.
     ------------------------------------------------------------------ */
  useEffect(() => {
    if (usuario?.role !== 'USER') {
      setCarrito(null);
      return;
    }

    // Si el usuario cambia antes de que llegue la respuesta (por ejemplo,
    // cierra la sesión), cancelamos la request: ese carrito ya no es de nadie.
    const control = new AbortController();

    setCargandoCarrito(true);
    setErrorCarrito('');

    obtenerCarrito(control.signal)
      .then((datos) => {
        if (!control.signal.aborted) setCarrito(datos);
      })
      .catch((error) => {
        // El contador del navbar simplemente no se actualiza, pero la vista
        // del carrito sí tiene que poder contar qué pasó.
        if (!control.signal.aborted) setErrorCarrito(error.message);
      })
      .finally(() => {
        if (!control.signal.aborted) setCargandoCarrito(false);
      });

    return () => control.abort();
  }, [usuario]);

  /* ------------------------------------------------------------------
     Las categorías se piden UNA vez, al abrir la aplicación, y se reparten
     por props. Son públicas, así que no dependen de quién esté logueado.
     ------------------------------------------------------------------ */
  useEffect(() => {
    const control = new AbortController();

    obtenerCategorias(control.signal)
      .then((pagina) => {
        if (!control.signal.aborted) setCategorias(pagina.content ?? []);
      })
      .catch((error) => {
        // El catálogo funciona igual sin categorías: solo no se ven los chips.
        if (!control.signal.aborted) setErrorCategorias(error.message);
      })
      .finally(() => {
        if (!control.signal.aborted) setCargandoCategorias(false);
      });

    return () => control.abort();
  }, []);

  /* ------------------------------------------------------------------
     El token vence a las 24 horas. Cuando el cliente HTTP recibe un 401
     avisa con un evento, y nosotros cerramos la sesión y mandamos al login
     una sola vez para toda la aplicación.
     ------------------------------------------------------------------ */
  useEffect(() => {
    function alExpirarSesion() {
      setUsuario(null);
      setCarrito(null);
      avisar('info', 'Tu sesión venció. Volvé a ingresar.');
      navegar('/ingresar');
    }

    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirarSesion);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirarSesion);
  }, [navegar, avisar]);

  /** Login o registro exitoso: guardamos el token y actualizamos el estado. */
  function alIniciarSesion(respuesta) {
    guardarSesion(respuesta);
    setUsuario(leerUsuario());
  }

  /**
   * La tienda creó una categoría: la sumamos a la lista que ya teníamos, así
   * el catálogo, el pie y el formulario la ven sin volver a pedir todas.
   */
  function alCrearCategoria(nueva) {
    setCategorias((actuales) => [...actuales, nueva]);
  }

  /** Cerrar sesión: se borra el token y el carrito deja de mostrarse. */
  function alCerrarSesion() {
    borrarSesion();
    setUsuario(null);
    setCarrito(null);
    avisar('info', 'Cerraste la sesión.');
  }

  /**
   * Agregar un producto al carrito.
   *
   * Está acá y no en cada vista porque lo usan el catálogo y el detalle del
   * producto, y las dos tienen que dejar el contador del navbar actualizado.
   * El backend devuelve el carrito completo después de agregar, así que con
   * esa respuesta ya refrescamos todo.
   */
  async function agregarProducto(producto, cantidad = 1) {
    // Un visitante sin cuenta no puede comprar: lo mandamos a loguearse.
    if (!usuario) {
      avisar('info', 'Iniciá sesión para agregar productos al carrito.');
      navegar('/ingresar', { state: { volverA: `/productos/${producto.id}` } });
      return;
    }

    // La tienda no compra en su propio negocio.
    if (usuario.role !== 'USER') {
      avisar('error', 'La cuenta de la tienda no puede comprar. Entrá con una cuenta de comprador.');
      return;
    }

    try {
      const carritoActualizado = await agregarAlCarrito(producto.id, cantidad);
      setCarrito(carritoActualizado);
      avisar(
        'exito',
        cantidad === 1
          ? `Agregaste ${producto.name} al carrito.`
          : `Agregaste ${cantidad} unidades de ${producto.name} al carrito.`,
      );
    } catch (error) {
      // El mensaje viene del backend: por ejemplo "Stock insuficiente para
      // Catan. Disponible: 2, solicitado: 5".
      avisar('error', error.message);
    }
  }

  return (
    <div className="pagina">
      <Navbar usuario={usuario} carrito={carrito} alCerrarSesion={alCerrarSesion} />

      <main>
        <Routes>
          {/* ---------------- Público ---------------- */}
          <Route
            path="/"
            element={
              <Catalogo usuario={usuario} categorias={categorias} alAgregar={agregarProducto} />
            }
          />
          <Route
            path="/productos/:id"
            element={<DetalleProducto usuario={usuario} alAgregar={agregarProducto} />}
          />
          <Route path="/ingresar" element={<Ingresar alIniciarSesion={alIniciarSesion} />} />
          <Route path="/registro" element={<Registro alIniciarSesion={alIniciarSesion} />} />

          {/* ---------------- Solo compradores (USER) ---------------- */}
          <Route
            path="/carrito"
            element={
              <RutaProtegida usuario={usuario} rol="USER">
                <Carrito
                  carrito={carrito}
                  setCarrito={setCarrito}
                  cargando={cargandoCarrito}
                  errorInicial={errorCarrito}
                  avisar={avisar}
                />
              </RutaProtegida>
            }
          />
          <Route
            path="/pagar"
            element={
              <RutaProtegida usuario={usuario} rol="USER">
                <Pagar carrito={carrito} setCarrito={setCarrito} cargando={cargandoCarrito} />
              </RutaProtegida>
            }
          />
          <Route
            path="/mis-compras"
            element={
              <RutaProtegida usuario={usuario} rol="USER">
                <MisCompras />
              </RutaProtegida>
            }
          />
          <Route
            path="/mis-compras/:id"
            element={
              <RutaProtegida usuario={usuario} rol="USER">
                <DetalleCompra />
              </RutaProtegida>
            }
          />

          {/* ---------------- Solo la tienda (ADMIN) ---------------- */}
          <Route
            path="/admin/productos"
            element={
              <RutaProtegida usuario={usuario} rol="ADMIN">
                <AdminProductos avisar={avisar} />
              </RutaProtegida>
            }
          />
          <Route
            path="/admin/productos/baja"
            element={
              <RutaProtegida usuario={usuario} rol="ADMIN">
                <AdminProductosBaja avisar={avisar} />
              </RutaProtegida>
            }
          />
          <Route
            path="/admin/productos/nuevo"
            element={
              <RutaProtegida usuario={usuario} rol="ADMIN">
                <FormularioProducto
                  categorias={categorias}
                  cargandoCategorias={cargandoCategorias}
                  avisar={avisar}
                />
              </RutaProtegida>
            }
          />
          <Route
            path="/admin/productos/:id/editar"
            element={
              <RutaProtegida usuario={usuario} rol="ADMIN">
                <FormularioProducto
                  categorias={categorias}
                  cargandoCategorias={cargandoCategorias}
                  avisar={avisar}
                />
              </RutaProtegida>
            }
          />
          <Route
            path="/admin/categorias"
            element={
              <RutaProtegida usuario={usuario} rol="ADMIN">
                <AdminCategorias
                  categorias={categorias}
                  cargando={cargandoCategorias}
                  errorDeCarga={errorCategorias}
                  alCrear={alCrearCategoria}
                  avisar={avisar}
                />
              </RutaProtegida>
            }
          />
          <Route
            path="/admin/usuarios"
            element={
              <RutaProtegida usuario={usuario} rol="ADMIN">
                <AdminUsuarios usuario={usuario} avisar={avisar} />
              </RutaProtegida>
            }
          />

          {/* Cualquier dirección que no exista cae acá */}
          <Route path="*" element={<NoEncontrado />} />
        </Routes>
      </main>

      <Pie usuario={usuario} categorias={categorias} />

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
