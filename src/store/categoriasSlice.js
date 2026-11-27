/* ==========================================================================
   categoriasSlice - las categorías (entidad Category)
   --------------------------------------------------------------------------
   Las usan cuatro lugares: los chips del catálogo, el pie de página, el
   formulario de productos y el panel de categorías. Antes cada uno las pedía
   por su cuenta; ahora se piden una vez y quedan en el store para todos.
   ========================================================================== */

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as api from '../api/categorias';

/**
 * Pide las categorías solo si todavía no las tenemos. El "condition" de
 * createAsyncThunk se fija antes de arrancar: si devuelve false, el thunk no
 * se ejecuta y no sale ningún pedido al backend.
 */
export const cargarCategorias = createAsyncThunk(
  'categorias/cargar',
  async (_, { signal }) => {
    const pagina = await api.obtenerCategorias(signal);
    return pagina.content ?? [];
  },
  {
    condition: (_, { getState }) => {
      const { categorias } = getState();
      return !categorias.cargadas && !categorias.cargando;
    },
  },
);

export const crearCategoria = createAsyncThunk('categorias/crear', (descripcion) =>
  api.crearCategoria(descripcion),
);

const categoriasSlice = createSlice({
  name: 'categorias',
  initialState: {
    lista: [],
    cargadas: false,
    cargando: false,
    error: null,
    creando: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(cargarCategorias.pending, (state) => {
        state.cargando = true;
        state.error = null;
      })
      .addCase(cargarCategorias.fulfilled, (state, action) => {
        state.cargando = false;
        state.cargadas = true;
        state.lista = action.payload;
      })
      .addCase(cargarCategorias.rejected, (state, action) => {
        state.cargando = false;
        state.error = action.error.message;
      })

      .addCase(crearCategoria.pending, (state) => {
        state.creando = true;
      })
      .addCase(crearCategoria.fulfilled, (state, action) => {
        state.creando = false;
        // La nueva aparece enseguida en los chips, el pie y los formularios.
        state.lista.push(action.payload);
      })
      .addCase(crearCategoria.rejected, (state) => {
        state.creando = false;
      });
  },
});

export default categoriasSlice.reducer;
