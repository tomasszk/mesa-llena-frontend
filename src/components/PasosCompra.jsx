/* ==========================================================================
   PasosCompra
   --------------------------------------------------------------------------
   La barrita de pasos que se ve arriba del carrito, del pago y del
   comprobante: 1 Carrito -> 2 Pago -> 3 Listo. Le muestra al comprador en
   qué parte de la compra está y cuánto le falta.

   Recibe por props cuál es el paso actual; los anteriores se marcan como
   hechos.
   ========================================================================== */

const PASOS = ['Carrito', 'Pago', 'Listo'];

function PasosCompra({ actual }) {
  return (
    <ol className="pasos-compra" aria-label="Pasos de la compra">
      {PASOS.map((nombre, i) => {
        const numero = i + 1;
        const estado = numero < actual ? 'hecho' : numero === actual ? 'actual' : '';

        return (
          <li
            key={nombre}
            className={`paso ${estado}`}
            aria-current={numero === actual ? 'step' : undefined}
          >
            <span className="paso-numero">{numero < actual ? '✓' : numero}</span>
            {nombre}
          </li>
        );
      })}
    </ol>
  );
}

export default PasosCompra;
