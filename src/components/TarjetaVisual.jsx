/* ==========================================================================
   TarjetaVisual
   --------------------------------------------------------------------------
   El dibujo de la tarjeta que acompaña al formulario de pago. Se va llenando
   a medida que el comprador escribe, y cuando pasa al código de seguridad se
   da vuelta para mostrar el dorso, que es donde está impreso ese código.

   Es un componente "tonto": no tiene estado propio. Todo lo que muestra le
   llega por props desde la vista de pago, y el giro es una clase de CSS
   (dada-vuelta) que se pone o se saca según la prop mostrarDorso.
   ========================================================================== */

import { agruparNumero } from '../tarjeta';

/** Cómo se escribe cada marca en la tarjeta. */
const NOMBRE_MARCA = {
  VISA: 'VISA',
  MASTERCARD: 'mastercard',
  AMEX: 'AMERICAN EXPRESS',
};

function TarjetaVisual({ numero, titular, vencimiento, codigo, marca, mostrarDorso }) {
  // Mientras no hay número mostramos los puntitos de un número de ejemplo,
  // así se ve dónde va a ir cada grupo.
  const numeroVisible = numero ? agruparNumero(numero) : '•••• •••• •••• ••••';

  return (
    <div className={`tarjeta-visual ${mostrarDorso ? 'dada-vuelta' : ''}`} aria-hidden="true">
      <div className="tarjeta-visual-interior">
        {/* ---------- Frente ---------- */}
        <div className={`tarjeta-cara tarjeta-frente marca-${(marca ?? 'ninguna').toLowerCase()}`}>
          <div className="tarjeta-fila">
            <span className="tarjeta-chip" />
            <span className="tarjeta-marca">{NOMBRE_MARCA[marca] ?? ''}</span>
          </div>

          <div className="tarjeta-numero">{numeroVisible}</div>

          <div className="tarjeta-fila">
            <div>
              <span className="tarjeta-rotulo">Titular</span>
              <span className="tarjeta-dato">{titular.trim() || 'NOMBRE Y APELLIDO'}</span>
            </div>
            <div>
              <span className="tarjeta-rotulo">Vence</span>
              <span className="tarjeta-dato">{vencimiento || 'MM/AA'}</span>
            </div>
          </div>
        </div>

        {/* ---------- Dorso ---------- */}
        <div className="tarjeta-cara tarjeta-dorso">
          <div className="tarjeta-banda" />
          <div className="tarjeta-firma">
            {/* El código no se muestra: lo tapamos con puntos */}
            <span>{codigo ? '•'.repeat(codigo.length) : '•••'}</span>
          </div>
          <span className="tarjeta-rotulo tarjeta-rotulo-dorso">Código de seguridad</span>
        </div>
      </div>
    </div>
  );
}

export default TarjetaVisual;
