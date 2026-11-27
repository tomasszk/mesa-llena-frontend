/* ==========================================================================
   TarjetaEsqueleto
   --------------------------------------------------------------------------
   Lo que se ve en la grilla mientras el backend responde: la silueta de una
   tarjeta de producto con un brillo que la recorre. Así la pantalla no salta
   de "vacía" a "llena" y el usuario ya ve dónde van a aparecer los juegos.

   Es solo dibujo (CSS): no recibe datos ni tiene estado.
   ========================================================================== */

function TarjetaEsqueleto() {
  return (
    <div className="tarjeta-producto esqueleto" aria-hidden="true">
      <div className="esqueleto-bloque esqueleto-imagen" />
      <div className="esqueleto-datos">
        <div className="esqueleto-bloque esqueleto-linea corta" />
        <div className="esqueleto-bloque esqueleto-linea" />
        <div className="esqueleto-bloque esqueleto-linea media" />
        <div className="esqueleto-bloque esqueleto-boton" />
      </div>
    </div>
  );
}

export default TarjetaEsqueleto;
