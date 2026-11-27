/* ==========================================================================
   Cliente HTTP (axios) - el único lugar del frontend que habla con el backend
   --------------------------------------------------------------------------
   En la tercera entrega pasamos de fetch a axios, como en el material de
   Redux de la cátedra. Gracias a que todas las requests ya pasaban por este
   archivo, el cambio se hizo acá y el resto de la carpeta api/ (y las vistas)
   no se enteraron.

   Lo que aprovechamos de axios:
   1) Una instancia con la URL base del backend: las funciones solo escriben
      la ruta ("/products", "/carts/items"...).
   2) Interceptores. El de request agrega el token; el de response traduce
      los errores del backend a un mensaje en castellano. Los dos están en UN
      solo lugar en vez de repetirse en cada pedido.
   3) Convierte solo el JSON (ida y vuelta) y arma el multipart de las fotos.

   Los thunks de Redux (src/store/) llaman a estas funciones; los componentes
   nunca llaman a axios directamente.
   ========================================================================== */

import axios from 'axios';

// La URL del backend sale de la variable de entorno VITE_API_URL (archivo .env).
const URL_API = import.meta.env.VITE_API_URL || 'http://localhost:4002';

/**
 * Nombre del evento que avisa que el token dejó de servir.
 *
 * El JWT vence a las 24 horas. Cuando eso pasa, el backend responde 401. El
 * cliente avisa una sola vez con un evento y App lo escucha: despacha la
 * acción de sesión vencida y manda al login. Es un aviso entre partes de
 * nuestro propio código, no estamos tocando el DOM a mano.
 */
export const EVENTO_SESION_EXPIRADA = 'mesallena:sesion-expirada';

/** La instancia de axios que usa toda la aplicación. */
const api = axios.create({ baseURL: URL_API });

/*
 * De dónde sale el token.
 *
 * El token vive en el store de Redux (authSlice), no en localStorage. Este
 * archivo no puede importar el store directamente: se armaría un ciclo
 * (store -> slices -> api -> store). Por eso main.jsx, que tiene el store,
 * llama a conectarStore una vez al arrancar y nos deja una función para
 * leer el token cuando haga falta.
 */
let leerToken = () => null;

export function conectarStore(store) {
  leerToken = () => store.getState().auth.usuario?.token ?? null;
}

/* --------------------------------------------------------------------------
   Interceptor de REQUEST: agrega el token.

   Cada pedido indica con "conToken" si es de un endpoint protegido. Si lo es,
   el token viaja en el header Authorization con el prefijo "Bearer ",
   igual que como lo mandamos desde Insomnia. A los endpoints públicos no se
   lo mandamos: no lo necesitan.
   -------------------------------------------------------------------------- */
api.interceptors.request.use((config) => {
  if (config.conToken) {
    const token = leerToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** El mensaje para la pantalla cuando el backend no manda uno. */
function mensajePorDefecto(status) {
  if (status === 401) return 'Tenés que iniciar sesión para hacer esto.';
  if (status === 403) return 'Tu cuenta no tiene permiso para hacer esto.';
  if (status === 404) return 'No encontramos lo que estabas buscando.';
  return `El servidor respondió con un error (${status}).`;
}

/* --------------------------------------------------------------------------
   Interceptor de RESPONSE: traduce los errores.

   Nuestro GlobalExceptionHandler siempre devuelve { timestamp, status, error,
   message }, así que usamos "message". El Error que sale de acá lleva además
   el status, para que se pueda distinguir, por ejemplo, un pago rechazado
   (402) de un dato mal cargado (400).
   -------------------------------------------------------------------------- */
api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    // Lo cancelamos nosotros (ver get, más abajo): no es un error de red y no
    // hay nada que traducir.
    if (axios.isCancel(error)) return Promise.reject(error);

    // Sin respuesta: el backend está apagado, es otro puerto o el CORS no
    // dejó pasar el pedido.
    if (!error.response) {
      return Promise.reject(
        new Error(
          `No pudimos conectarnos con el servidor. Verificá que el backend esté corriendo en ${URL_API}.`,
        ),
      );
    }

    const { status, data } = error.response;

    // Token vencido o inválido en un pedido que lo mandaba: avisamos para
    // que App cierre la sesión.
    if (status === 401 && error.config?.conToken) {
      window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
      const vencida = new Error('Tu sesión venció. Volvé a iniciar sesión para continuar.');
      vencida.status = 401;
      return Promise.reject(vencida);
    }

    const traducido = new Error(data?.message || data?.error || mensajePorDefecto(status));
    traducido.status = status;
    return Promise.reject(traducido);
  },
);

/**
 * Hace el pedido y devuelve directamente los datos de la respuesta.
 * Un 204 (sin contenido, como el DELETE de un producto) devuelve null.
 */
async function pedir(config) {
  const respuesta = await api.request(config);
  return respuesta.status === 204 ? null : respuesta.data;
}

/* --------------------------------------------------------------------------
   Atajos por método HTTP. Los módulos de api/ usan estos.
   -------------------------------------------------------------------------- */

/**
 * GET. Es el único que recibe "senal", porque es el que piden los thunks de
 * carga al abrir una pantalla.
 *
 * createAsyncThunk le da a cada thunk una "signal" (un AbortController). Si
 * la vista llama a pedido.abort() en la limpieza de su useEffect, axios corta
 * la request en el momento: el navegador no sigue descargando algo que ya
 * nadie va a mostrar. Sin pasarle la señal a axios, el thunk se cancelaba
 * pero la request seguía viajando igual.
 */
export function get(ruta, conToken = false, senal) {
  return pedir({ url: ruta, method: 'GET', conToken, signal: senal });
}

export function post(ruta, cuerpo, conToken = false) {
  return pedir({ url: ruta, method: 'POST', data: cuerpo, conToken });
}

export function put(ruta, cuerpo, conToken = false) {
  return pedir({ url: ruta, method: 'PUT', data: cuerpo, conToken });
}

export function patch(ruta, cuerpo, conToken = false) {
  return pedir({ url: ruta, method: 'PATCH', data: cuerpo, conToken });
}

export function eliminar(ruta, conToken = false) {
  return pedir({ url: ruta, method: 'DELETE', conToken });
}

/**
 * POST de un formulario con archivos (multipart/form-data).
 * Con un FormData, axios deja que el navegador ponga el Content-Type con el
 * "boundary" que separa cada parte. No hay que declararlo a mano.
 */
export function postFormulario(ruta, formData, conToken = true) {
  return pedir({ url: ruta, method: 'POST', data: formData, conToken });
}

/** PUT de un formulario con archivos (multipart/form-data). */
export function putFormulario(ruta, formData, conToken = true) {
  return pedir({ url: ruta, method: 'PUT', data: formData, conToken });
}
