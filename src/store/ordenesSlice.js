/* ==========================================================================
   ordenesSlice - las compras (entidad Order) y el pago
   --------------------------------------------------------------------------
   Tiene tres partes:
   - el historial de "Mis compras" (paginado),
   - la orden que se está mirando en el detalle,
   - el estado del pago: procesando, el error y si la tarjeta fue rechazada.
   ========================================================================== */

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as api from '../api/ordenes';
import { sesionCerrada } from './authSlice';

export const cargarMisOrdenes = createAsyncThunk(
  'ordenes/cargarMisOrdenes',
  ({ page, size }, { signal }) => api.obtenerMisOrdenes({ page, size }, signal),
);

/**
 * Busca una orden en lo que ya tiene el store: la última que se pagó o se
 * miró ("actual"), o la página de "Mis compras" ("lista"). Lo usan el
 * detalle de la compra y el condition de cargarOrden.
 */
export function buscarOrden(ordenes, id) {
  if (ordenes.actual && String(ordenes.actual.id) === String(id)) return ordenes.actual;
  return ordenes.lista.find((orden) => String(orden.id) === String(id)) ?? null;
}

/**
 * Detalle de una orden. El "condition" evita pedirla si el store ya la tiene:
 * al terminar de pagar, el checkout ya devolvió la orden (quedó en "actual"),
 * y al entrar desde "Mis compras" ya está en "lista". Solo va al backend si
 * alguien escribe la dirección a mano.
 */
export const cargarOrden = createAsyncThunk(
  'ordenes/cargarOrden',
  (id, { signal }) => api.obtenerOrden(id, signal),
  {
    condition: (id, { getState }) => !buscarOrden(getState().ordenes, id),
  },
);

/**
 * El checkout con el pago simulado.
 *
 * Acá usamos rejectWithValue: cuando una promesa falla, createAsyncThunk solo
 * guarda el mensaje del error, y nosotros necesitamos también el status para
 * saber si la tarjeta fue rechazada (402) o si fue otro problema (400).
 */
export const pagar = createAsyncThunk('ordenes/pagar', async (pago, { rejectWithValue }) => {
  try {
    return await api.hacerCheckout(pago);
  } catch (e) {
    return rejectWithValue({ mensaje: e.message, status: e.status });
  }
});

const ordenesSlice = createSlice({
  name: 'ordenes',
  initialState: {
    // Historial
    lista: [],
    totalPaginas: 0,
    cargoLista: false, // true cuando ya llegó al menos una página
    cargandoLista: false,
    errorLista: null,
    // Detalle
    actual: null,
    cargandoActual: false,
    errorActual: null,
    // Pago
    pagando: false,
    errorPago: null,
    pagoRechazado: false,
  },
  reducers: {
    limpiarErrorPago: (state) => {
      state.errorPago = null;
      state.pagoRechazado = false;
    },
  },
  extraReducers: (builder) => {
    builder
      // --- Historial ---
      .addCase(cargarMisOrdenes.pending, (state) => {
        state.cargandoLista = true;
        state.errorLista = null;
      })
      .addCase(cargarMisOrdenes.fulfilled, (state, action) => {
        state.cargandoLista = false;
        state.cargoLista = true;
        // El backend devuelve un Page de Spring: los datos están en content.
        state.lista = action.payload.content ?? [];
        state.totalPaginas = action.payload.totalPages ?? 0;
      })
      .addCase(cargarMisOrdenes.rejected, (state, action) => {
        // Un pedido cancelado (abort) no es un error: lo ignoramos.
        if (action.meta.aborted) return;
        state.cargandoLista = false;
        state.errorLista = action.error.message;
      })

      // --- Detalle ---
      .addCase(cargarOrden.pending, (state) => {
        state.cargandoActual = true;
        state.errorActual = null;
      })
      .addCase(cargarOrden.fulfilled, (state, action) => {
        state.cargandoActual = false;
        state.actual = action.payload;
      })
      .addCase(cargarOrden.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.cargandoActual = false;
        state.errorActual = action.error.message;
      })

      // --- Pago ---
      .addCase(pagar.pending, (state) => {
        state.pagando = true;
        state.errorPago = null;
        state.pagoRechazado = false;
      })
      .addCase(pagar.fulfilled, (state, action) => {
        state.pagando = false;
        // La orden nueva queda como la "actual": es la que va a mostrar el
        // comprobante.
        state.actual = action.payload;
      })
      .addCase(pagar.rejected, (state, action) => {
        state.pagando = false;
        state.errorPago = action.payload?.mensaje ?? action.error.message;
        state.pagoRechazado = action.payload?.status === 402;
      })

      // Al cerrar sesión se olvidan las compras: si entra otra persona en la
      // misma computadora, no tiene que ver ni por un instante las anteriores.
      .addCase(sesionCerrada, (state) => {
        state.lista = [];
        state.totalPaginas = 0;
        state.cargoLista = false;
        state.actual = null;
      });
  },
});

export const { limpiarErrorPago } = ordenesSlice.actions;
export default ordenesSlice.reducer;
