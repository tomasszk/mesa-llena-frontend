/* ==========================================================================
   MarcoAcceso
   --------------------------------------------------------------------------
   El marco de las pantallas de Ingresar y Crear cuenta: a la izquierda la
   foto de la portada con un mensaje de la marca, y a la derecha el
   formulario, que le llega como children.

   Así las dos pantallas se ven igual que el resto de la tienda sin repetir
   el mismo bloque en cada una. "children" es la prop especial de React con
   lo que se escribe entre <MarcoAcceso> y </MarcoAcceso>.
   ========================================================================== */

import fotoPortada from '../assets/portada.jpg';

function MarcoAcceso({ titulo, children }) {
  return (
    <div className="acceso">
      {/* La foto y el texto son decorativos: el lector de pantalla los saltea */}
      <aside className="acceso-visual" aria-hidden="true">
        <img src={fotoPortada} alt="" />
        <div className="acceso-visual-texto">
          <span className="portada-sello">Mesa Llena</span>
          <p className="acceso-frase">{titulo}</p>
        </div>
      </aside>

      <div className="acceso-formulario">{children}</div>
    </div>
  );
}

export default MarcoAcceso;
