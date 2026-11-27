/* ==========================================================================
   carritoSlice - el carrito del comprador (entidad Cart)
   --------------------------------------------------------------------------
   Antes el carrito vivía en App y bajaba por props al navbar (para el
   contador) y a la vista del carrito. Ahora los dos lo leen del store, así
   que siempre muestran lo mismo sin pasar nada de mano en mano.

   Todas las operaciones del backend (agregar, cambiar cantidad, quitar,
   vaciar) devuelven el carrito completo ya actualizado: por eso todas
   terminan igual, guardando esa respuesta en "datos".
   ========================================================================== */

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as api from '../api/carrito';
import { sesionCerrada } from './authSlice';
import { pagar } from './ordenesSlice';

export const cargarCarrito = createAsyncThunk('carrito/cargar', (_, { signal }) =>
  api.obtenerCarrito(signal),
);

export const agregarAlCarrito = createAsyncThunk(
  'carrito/agregar',
  ({ productId, cantidad }) => api.agregarAlCarrito(productId, cantidad),
);

export const cambiarCantidad = createAsyncThunk(
  'carrito/cambiarCantidad',
  ({ itemId, cantidad }) => api.actualizarCantidad(itemId, cantidad),
);

export const quitarDelCarrito = createAsyncThunk('carrito/quitar', (itemId) =>
  api.quitarDelCarrito(itemId),
);

export const vaciarCarrito = createAsyncThunk('carrito/vaciar', () => api.vaciarCarrito());

/** Las cuatro operaciones que modifican el carrito y lo devuelven entero. */
const OPERACIONES = [agregarAlCarrito, cambiarCantidad, quitarDelCarrito, vaciarCarrito];

const carritoSlice = createSlice({
  name: 'carrito',
  initialState: {
    datos: null, // la CartResponse del backend: { items, total, ... }
    cargando: false, // la carga inicial
    ocupado: false, // alguna operación en curso: se bloquean los botones
    error: null,
  },
  reducers: {
    limpiarErrorCarrito: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(cargarCarrito.pending, (state) => {
        state.cargando = true;
        state.error = null;
      })
      .addCase(cargarCarrito.fulfilled, (state, action) => {
        state.cargando = false;
        state.datos = action.payload;
      })
      .addCase(cargarCarrito.rejected, (state, action) => {
        // Cancelado por App (cerró la sesión antes de que llegara): no es un error.
        if (action.meta.aborted) return;
        state.cargando = false;
        state.error = action.error.message;
      });

    for (const operacion of OPERACIONES) {
      builder
        .addCase(operacion.pending, (state) => {
          state.ocupado = true;
          state.error = null;
        })
        .addCase(operacion.fulfilled, (state, action) => {
          state.ocupado = false;
          state.datos = action.payload;
        })
        .addCase(operacion.rejected, (state, action) => {
          state.ocupado = false;
          state.error = action.error.message;
        });
    }

    // Acciones de OTROS slices que también cambian el carrito:
    builder
      // Al pagar, el backend convierte el carrito en una orden y lo vacía.
      .addCase(pagar.fulfilled, (state) => {
        if (state.datos) {
          state.datos.items = [];
          state.datos.total = 0;
        }
      })
      // Sin sesión no hay carrito que mostrar.
      .addCase(sesionCerrada, (state) => {
        state.datos = null;
        state.error = null;
      });
  },
});

export const { limpiarErrorCarrito } = carritoSlice.actions;
export default carritoSlice.reducer;
