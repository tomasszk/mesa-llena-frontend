/* ==========================================================================
   avisosSlice - el cartelito flotante de confirmación o error
   --------------------------------------------------------------------------
   No es una entidad de la base de datos: es estado de la interfaz. Lo
   pusimos en Redux porque lo disparan muchas vistas distintas (agregar al
   carrito, guardar un producto, cerrar sesión...). Antes eso obligaba a
   pasar la función "avisar" por props a cada una; ahora cualquier componente
   hace dispatch(avisar('exito', 'Listo')).
   ========================================================================== */

import { createSlice } from '@reduxjs/toolkit';

const avisosSlice = createSlice({
  name: 'avisos',
  initialState: { actual: null },
  reducers: {
    avisar: {
      reducer: (state, action) => {
        state.actual = action.payload;
      },
      // El "prepare" arma el payload antes de que llegue al reducer. Le
      // ponemos la hora como clave: si sale dos veces el mismo aviso, React
      // vuelve a montar el cartel y la animación se reinicia. Va acá y no en
      // el reducer porque Date.now() no es puro.
      prepare: (tipo, texto) => ({ payload: { tipo, texto, clave: Date.now() } }),
    },
    cerrarAviso: (state) => {
      state.actual = null;
    },
  },
});

export const { avisar, cerrarAviso } = avisosSlice.actions;
export default avisosSlice.reducer;
