/* ==========================================================================
   Punto de entrada de la aplicación
   --------------------------------------------------------------------------
   React no renderiza sobre todo el documento: se le da UN nodo del HTML (el
   div#root de index.html) y de ahí para abajo maneja todo él.

   Dos "envoltorios" rodean a App:
   - <Provider store={store}>: conecta Redux. Cualquier componente que esté
     adentro puede leer el estado global con useSelector y despachar
     acciones con useDispatch, sin que nadie le pase nada por props.
   - <BrowserRouter>: habilita las rutas (Link, NavLink, useNavigate...).
   ========================================================================== */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { store } from './store/store';
import { conectarStore } from './api/cliente';
import './index.css';
import './App.css';

// El cliente HTTP lee el token del store (ver api/cliente.js).
conectarStore(store);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
);
