/* ==========================================================================
   productosSlice - el catálogo y la gestión de productos (entidad Product)
   --------------------------------------------------------------------------
   Guarda cuatro cosas:
   - "lista": la página de productos que se está viendo. La usan el catálogo
     y la tabla del panel de la tienda (nunca están las dos a la vez).
   - "detalle": el producto abierto en su página, con sus "relacionados".
   - "dadosDeBaja": los productos que la tienda sacó del catálogo, para
     poder reactivarlos.
   - "ocupado": si hay una operación de la tienda en curso (stock,
     descuento, baja, reactivación, alta o edición), para bloquear los
     botones.

   Los thunks de carga le pasan a axios la "signal" que les da
   createAsyncThunk: así, cuando la vista cancela el pedido, también se corta
   la request (ver api/cliente.js).

   Los filtros y la página que el usuario está mirando NO están acá: son de
   una sola vista y viven en el useState del catálogo. A Redux va lo que
   comparten varias partes de la aplicación o lo que viene del backend.
   ========================================================================== */

import { createAsyncThunk, createSlice, isFulfilled, isPending, isRejected } from '@reduxjs/toolkit';
import * as api from '../api/productos';

/* ------------------------------- Lectura ------------------------------- */

/** Una página del catálogo, con filtros: { page, size, categoryId, search, sort... } */
export const cargarProductos = createAsyncThunk('productos/cargar', (filtros, { signal }) =>
  api.obtenerProductos(filtros, signal),
);

export const cargarProducto = createAsyncThunk('productos/cargarUno', (id, { signal }) =>
  api.obtenerProducto(id, signal),
);

/**
 * Juegos de una categoría, para el final del detalle. Pide uno de más porque
 * uno de los que vuelven puede ser el que se está mirando: lo descarta la
 * vista. Así, si el usuario pasa a otro juego de la misma categoría, esta
 * lista sigue sirviendo y no se vuelve a pedir.
 */
export const cargarRelacionados = createAsyncThunk(
  'productos/cargarRelacionados',
  async ({ categoryId, cantidad }, { signal }) => {
    const pagina = await api.obtenerProductos({ categoryId, size: cantidad + 1 }, signal);
    return pagina.content ?? [];
  },
);

/** Los productos dados de baja (solo la tienda). */
export const cargarDadosDeBaja = createAsyncThunk('productos/cargarDadosDeBaja', (_, { signal }) =>
  api.obtenerProductosDeBaja(signal),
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

/**
 * Deshace la baja lógica: el producto vuelve al catálogo con las mismas
 * fotos, precio y stock. El backend devuelve el producto reactivado.
 */
export const reactivar = createAsyncThunk('productos/reactivar', (id) =>
  api.reactivarProducto(id),
);

const OPERACIONES = [
  crearProducto,
  editarProducto,
  cambiarStock,
  cambiarDescuento,
  darDeBaja,
  reactivar,
];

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

    dadosDeBaja: [],
    cargandoDadosDeBaja: false,
    errorDadosDeBaja: null,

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
      })

      // Dados de baja
      .addCase(cargarDadosDeBaja.pending, (state) => {
        state.cargandoDadosDeBaja = true;
        state.errorDadosDeBaja = null;
      })
      .addCase(cargarDadosDeBaja.fulfilled, (state, action) => {
        state.cargandoDadosDeBaja = false;
        state.dadosDeBaja = action.payload ?? [];
      })
      .addCase(cargarDadosDeBaja.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.cargandoDadosDeBaja = false;
        state.errorDadosDeBaja = action.error.message;
      })

      // Reactivado: sale de la lista de dados de baja sin volver a pedirla.
      .addCase(reactivar.fulfilled, (state, action) => {
        state.dadosDeBaja = state.dadosDeBaja.filter((p) => p.id !== action.payload.id);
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
