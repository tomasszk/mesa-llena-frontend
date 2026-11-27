/* ==========================================================================
   El store de Redux: el único lugar donde vive el estado global
   --------------------------------------------------------------------------
   configureStore junta los reducers de todos los slices. Hay un slice por
   entidad de la base de datos (como pidió la cátedra), más uno chico para
   los avisos de la interfaz:

     auth        -> la sesión (quién está logueado)        User
     usuarios    -> la administración de cuentas           User (vista ADMIN)
     productos   -> catálogo, detalle y gestión            Product
     categorias  -> las categorías                         Category
     carrito     -> el carrito del comprador               Cart
     ordenes     -> el historial, el detalle y el pago     Order
     avisos      -> el cartelito flotante (estado de la interfaz)

   Redux Toolkit ya incluye el middleware thunk, que es el que permite
   despachar las funciones asíncronas (los createAsyncThunk de cada slice).
   ========================================================================== */

import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import usuariosReducer from './usuariosSlice';
import productosReducer from './productosSlice';
import categoriasReducer from './categoriasSlice';
import carritoReducer from './carritoSlice';
import ordenesReducer from './ordenesSlice';
import avisosReducer from './avisosSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    usuarios: usuariosReducer,
    productos: productosReducer,
    categorias: categoriasReducer,
    carrito: carritoReducer,
    ordenes: ordenesReducer,
    avisos: avisosReducer,
  },
});
