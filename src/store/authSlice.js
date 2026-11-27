/* ==========================================================================
   authSlice - la sesión (entidad User: quién está logueado)
   --------------------------------------------------------------------------
   Reemplaza al useState "usuario" que en la segunda entrega vivía en App y
   bajaba por props. Ahora cualquier componente lo lee con:

       const usuario = useSelector((state) => state.auth.usuario);

   El token JWT vive SOLO acá, en el store de Redux. En la segunda entrega lo
   guardábamos en localStorage, pero la profesora dijo que para la tercera
   usar localStorage está prohibido. La consecuencia: si se recarga la página
   (F5) el store arranca de cero y hay que volver a iniciar sesión.
   ========================================================================== */

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as autenticacion from '../api/autenticacion';

/**
 * Lo que guardamos del usuario. El backend devuelve
 * { access_token, role, username } y nos quedamos con eso mismo.
 */
function usuarioDesde(respuesta) {
  return {
    username: respuesta.username,
    role: respuesta.role,
    token: respuesta.access_token,
  };
}

/* --------------------------------------------------------------------------
   Thunks asíncronos. createAsyncThunk genera solo las tres acciones del
   ciclo de la promesa: pending, fulfilled y rejected.
   -------------------------------------------------------------------------- */

/** Login: devuelve { username, role, token }. */
export const iniciarSesion = createAsyncThunk('auth/iniciarSesion', async (datos) =>
  usuarioDesde(await autenticacion.iniciarSesion(datos)),
);

/** Registro: el backend devuelve lo mismo que el login, así queda logueado. */
export const registrarse = createAsyncThunk('auth/registrarse', async (datos) =>
  usuarioDesde(await autenticacion.registrarse(datos)),
);

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    usuario: null, // null si no hay nadie logueado
    enviando: false,
    error: null,
  },
  reducers: {
    // Cerrar sesión: alcanza con olvidar al usuario (y con él, el token).
    // Los otros slices escuchan esta acción para limpiar sus datos.
    sesionCerrada: (state) => {
      state.usuario = null;
    },
    limpiarErrorAuth: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Login y registro tienen el mismo ciclo, así que comparten los reducers.
    for (const thunk of [iniciarSesion, registrarse]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.enviando = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.enviando = false;
          state.usuario = action.payload;
        })
        .addCase(thunk.rejected, (state, action) => {
          state.enviando = false;
          state.error = action.error.message;
        });
    }
  },
});

export const { sesionCerrada, limpiarErrorAuth } = authSlice.actions;
export default authSlice.reducer;
