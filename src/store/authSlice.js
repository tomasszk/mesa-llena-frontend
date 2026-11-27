/* ==========================================================================
   authSlice - la sesión (entidad User: quién está logueado)
   --------------------------------------------------------------------------
   Reemplaza al useState "usuario" que antes vivía en App y bajaba por props.
   Ahora cualquier componente lo lee con:

       const usuario = useSelector((state) => state.auth.usuario);

   El token sigue guardado en localStorage (para sobrevivir a un F5); el slice
   arranca leyéndolo. Escribir en localStorage es un efecto secundario, así
   que se hace en los thunks y nunca en los reducers, que tienen que ser
   funciones puras.
   ========================================================================== */

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as autenticacion from '../api/autenticacion';
import { borrarSesion, guardarSesion, leerUsuario } from '../api/sesion';

/* --------------------------------------------------------------------------
   Thunks asíncronos. createAsyncThunk genera solo las tres acciones del
   ciclo de la promesa: pending, fulfilled y rejected.
   -------------------------------------------------------------------------- */

/** Login: guarda el token y devuelve { username, role, token }. */
export const iniciarSesion = createAsyncThunk('auth/iniciarSesion', async (datos) => {
  const respuesta = await autenticacion.iniciarSesion(datos);
  guardarSesion(respuesta);
  return leerUsuario();
});

/** Registro: el backend devuelve lo mismo que el login, así queda logueado. */
export const registrarse = createAsyncThunk('auth/registrarse', async (datos) => {
  const respuesta = await autenticacion.registrarse(datos);
  guardarSesion(respuesta);
  return leerUsuario();
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    usuario: leerUsuario(), // null si no hay nadie logueado
    enviando: false,
    error: null,
  },
  reducers: {
    // Se despacha cuando el cliente HTTP detecta que el token venció (401).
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

/**
 * Cerrar sesión. Es un thunk "a mano" (una función que recibe dispatch): el
 * middleware thunk que trae Redux Toolkit lo permite. Primero borra el token
 * de localStorage (efecto secundario) y después despacha la acción.
 */
export const cerrarSesion = () => (dispatch) => {
  borrarSesion();
  dispatch(sesionCerrada());
};

export default authSlice.reducer;
