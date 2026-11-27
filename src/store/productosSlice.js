/* ==========================================================================
   productosSlice - el catálogo y la gestión de productos (entidad Product)
   --------------------------------------------------------------------------
   Guarda tres cosas:
   - "lista": la página de productos que se está viendo. La usan el catálogo
     y la tabla del panel de la tienda (nunca están las dos a la vez).
   - "detalle": el producto abierto en su página, con sus "relacionados".
   - "ocupado": si hay una operación de la tienda en curso (stock,
     descuento, baja, alta o edición), para bloquear los botones.

   Los filtros y la página que el usuario está mirando NO están acá: son de
   una sola vista y viven en el useState del catálogo. A Redux va lo que
   comparten varias partes de la aplicación o lo que viene del backend.
   ========================================================================== */

import { createAsyncThunk, createSlice, isFulfilled, isPending, isRejected } from '@reduxjs/toolkit';
import * as api from '../api/productos';

/* ------------------------------- Lectura ------------------------------- */

/** Una página del catálogo, con filtros: { page, size, categoryId, search, sort... } */
export const cargarProductos = createAsyncThunk('productos/cargar', (filtros) =>
  api.obtenerProductos(filtros),
);

export const cargarProducto = createAsyncThunk('productos/cargarUno', (id) =>
  api.obtenerProducto(id),
);

/** Otros juegos de la misma categoría, para el final del detalle. */
export const cargarRelacionados = createAsyncThunk(
  'productos/cargarRelacionados',
  async ({ categoryId, excluirId, cantidad }) => {
    const pagina = await api.obtenerProductos({ categoryId, size: cantidad + 1 });
    return (pagina.content ?? []).filter((p) => p.id !== excluirId).slice(0, cantidad);
  },
);

/* --------------------------- Gestión (ADMIN) --------------------------- */

export const crearProducto = createAsyncThunk('productos/crear', (datos) =>
  api.crearProducto(datos),
);

export const editarProducto = createAsyncThunk('productos/editar', ({ id, datos }) =>
  api.actualizarProducto(id, datos),
);

export const cambiarStock = createAsyncThunk('productos/cambiarStock', ({ id, stock }) =>
  api.actualizarStock(id, stock),
);

export const cambiarDescuento = createAsyncThunk('productos/cambiarDescuento', ({ id, discount }) =>
  api.actualizarDescuento(id, discount),
);

/** Baja lógica: devolvemos el id para sacarlo de la lista. */
export const darDeBaja = createAsyncThunk('productos/darDeBaja', async (id) => {
  await api.eliminarProducto(id);
  return id;
});

const OPERACIONES = [crearProducto, editarProducto, cambiarStock, cambiarDescuento, darDeBaja];

const productosSlice = createSlice({
  name: 'productos',
  initialState: {
    lista: [],
    totalPaginas: 0,
    totalElementos: null,
    cargando: false,
    error: null,

    detalle: null,
    cargandoDetalle: false,
    errorDetalle: null,
    relacionados: [],

    ocupado: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      /*
       * Catálogo. Si el usuario cambia el filtro dos veces rápido, la vista
       * cancela (abort) el pedido viejo al volver a ejecutar su useEffect.
       * El pedido cancelado termina en "rejected" con meta.aborted: lo
       * ignoramos, así una respuesta vieja nunca pisa a la nueva.
       */
      .addCase(cargarProductos.pending, (state) => {
        state.cargando = true;
        state.error = null;
      })
      .addCase(cargarProductos.fulfilled, (state, action) => {
        state.cargando = false;
        // El backend devuelve un Page de Spring: los productos están en content.
        state.lista = action.payload.content ?? [];
        state.totalPaginas = action.payload.totalPages ?? 0;
        state.totalElementos = action.payload.totalElements ?? 0;
      })
      .addCase(cargarProductos.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.cargando = false;
        state.error = action.error.message;
        state.lista = [];
        state.totalElementos = null;
      })

      // Detalle
      .addCase(cargarProducto.pending, (state) => {
        state.cargandoDetalle = true;
        state.errorDetalle = null;
      })
      .addCase(cargarProducto.fulfilled, (state, action) => {
        state.cargandoDetalle = false;
        state.detalle = action.payload;
      })
      .addCase(cargarProducto.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.cargandoDetalle = false;
        state.errorDetalle = action.error.message;
        state.detalle = null;
      })

      // Relacionados: si fallan, simplemente no se muestran.
      .addCase(cargarRelacionados.pending, (state) => {
        state.relacionados = [];
      })
      .addCase(cargarRelacionados.fulfilled, (state, action) => {
        state.relacionados = action.payload;
      })

      // Cuando la tienda cambia stock o descuento, el backend devuelve el
      // producto actualizado: lo reemplazamos en la lista sin pedirla de nuevo.
      .addCase(cambiarStock.fulfilled, reemplazarEnLista)
      .addCase(cambiarDescuento.fulfilled, reemplazarEnLista)
      .addCase(darDeBaja.fulfilled, (state, action) => {
        state.lista = state.lista.filter((p) => p.id !== action.payload);
        if (state.totalElementos) state.totalElementos -= 1;
      });

    /*
     * "ocupado" mientras corre cualquier operación de la tienda.
     *
     * Redux Toolkit no deja registrar dos addCase para la misma acción (y
     * cambiarStock.fulfilled ya tiene el suyo arriba). Para reaccionar a
     * varias acciones a la vez está addMatcher: isPending(...OPERACIONES) es
     * true para el "pending" de cualquiera de esas operaciones. Los matchers
     * van siempre después de los addCase.
     */
    builder
      .addMatcher(isPending(...OPERACIONES), (state) => {
        state.ocupado = true;
      })
      .addMatcher(isFulfilled(...OPERACIONES), (state) => {
        state.ocupado = false;
      })
      .addMatcher(isRejected(...OPERACIONES), (state) => {
        state.ocupado = false;
      });
  },
});

/** Reducer compartido: pone el producto que vino del backend en su lugar. */
function reemplazarEnLista(state, action) {
  const indice = state.lista.findIndex((p) => p.id === action.payload.id);
  if (indice !== -1) state.lista[indice] = action.payload;
}

export default productosSlice.reducer;
