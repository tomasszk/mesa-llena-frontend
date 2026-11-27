/* ==========================================================================
   usuariosSlice - la administración de cuentas (entidad User, vista ADMIN)
   --------------------------------------------------------------------------
   Cubre "Administración de cuentas de usuario, incluyendo la asignación de
   permisos". No confundir con authSlice: aquel es "quién soy yo"; este es el
   listado de todas las cuentas que ve la tienda.
   ========================================================================== */

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as api from '../api/usuarios';

export const cargarUsuarios = createAsyncThunk('usuarios/cargar', ({ page, size }, { signal }) =>
  api.obtenerUsuarios({ page, size }, signal),
);

export const cambiarRol = createAsyncThunk('usuarios/cambiarRol', ({ id, role }) =>
  api.cambiarRol(id, role),
);

const usuariosSlice = createSlice({
  name: 'usuarios',
  initialState: {
    lista: [],
    totalPaginas: 0,
    total: 0,
    cargando: false,
    error: null,
    cambiandoId: null, // la cuenta a la que se le está cambiando el rol
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(cargarUsuarios.pending, (state) => {
        state.cargando = true;
        state.error = null;
      })
      .addCase(cargarUsuarios.fulfilled, (state, action) => {
        state.cargando = false;
        state.lista = action.payload.content ?? [];
        state.totalPaginas = action.payload.totalPages ?? 0;
        state.total = action.payload.totalElements ?? 0;
      })
      .addCase(cargarUsuarios.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.cargando = false;
        state.error = action.error.message;
      })

      // meta.arg es lo que se le pasó al thunk: así sabemos qué fila bloquear.
      .addCase(cambiarRol.pending, (state, action) => {
        state.cambiandoId = action.meta.arg.id;
      })
      .addCase(cambiarRol.fulfilled, (state, action) => {
        state.cambiandoId = null;
        const indice = state.lista.findIndex((u) => u.id === action.payload.id);
        if (indice !== -1) state.lista[indice] = action.payload;
      })
      .addCase(cambiarRol.rejected, (state) => {
        state.cambiandoId = null;
      });
  },
});

export default usuariosSlice.reducer;
