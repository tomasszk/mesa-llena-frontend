/* ==========================================================================
   useAgregarAlCarrito - un hook propio
   --------------------------------------------------------------------------
   El botón "Agregar al carrito" está en el catálogo y en el detalle del
   producto, y en los dos casos hay que hacer lo mismo:

   1) Si no hay sesión, mandar al login (y volver al producto después).
   2) Si es la cuenta de la tienda, avisar que la tienda no compra.
   3) Si es un comprador, despachar el thunk y avisar cómo salió.

   En vez de copiar esa lógica en las dos vistas, la escribimos una vez en un
   hook. Un hook propio es una función que usa otros hooks (useSelector,
   useDispatch, useNavigate) y se llama igual que ellos, con "use" adelante.
   ========================================================================== */

import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { agregarAlCarrito } from '../store/carritoSlice';
import { avisar } from '../store/avisosSlice';

function useAgregarAlCarrito() {
  const usuario = useSelector((state) => state.auth.usuario);
  const dispatch = useDispatch();
  const navegar = useNavigate();

  return async function agregar(producto, cantidad = 1) {
    if (!usuario) {
      dispatch(avisar('info', 'Iniciá sesión para agregar productos al carrito.'));
      navegar('/ingresar', { state: { volverA: `/productos/${producto.id}` } });
      return;
    }

    if (usuario.role !== 'USER') {
      dispatch(
        avisar('error', 'La cuenta de la tienda no puede comprar. Entrá con una cuenta de comprador.'),
      );
      return;
    }

    try {
      // unwrap() devuelve el resultado del thunk, o lanza el error si falló.
      await dispatch(agregarAlCarrito({ productId: producto.id, cantidad })).unwrap();
      dispatch(
        avisar(
          'exito',
          cantidad === 1
            ? `Agregaste ${producto.name} al carrito.`
            : `Agregaste ${cantidad} unidades de ${producto.name} al carrito.`,
        ),
      );
    } catch (error) {
      // Por ejemplo: "Stock insuficiente para Catan. Disponible: 2, solicitado: 5".
      dispatch(avisar('error', error.message));
    }
  };
}

export default useAgregarAlCarrito;
