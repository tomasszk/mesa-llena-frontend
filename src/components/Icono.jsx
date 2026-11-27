/* ==========================================================================
   Icono
   --------------------------------------------------------------------------
   Los íconos de línea de la interfaz (lupa, carrito, categorías, etc.).

   Son SVG escritos acá adentro y no una librería de íconos: así no sumamos
   una dependencia más y el trazo toma el color del texto que lo rodea
   (stroke="currentColor"), con lo que se pintan solos con la paleta.

   Es un solo componente que recibe el nombre del ícono por props, en vez de
   un componente por ícono: se usa como <Icono nombre="carrito" />.
   ========================================================================== */

/** El dibujo de cada ícono, en una grilla de 24 x 24. */
const DIBUJOS = {
  buscar: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  carrito: (
    <>
      <path d="M3 4h2l2.4 10.2a1.5 1.5 0 0 0 1.5 1.1h8.6a1.5 1.5 0 0 0 1.5-1.1L21 7H6.2" />
      <circle cx="9.5" cy="19.5" r="1.3" />
      <circle cx="17" cy="19.5" r="1.3" />
    </>
  ),
  bolsa: (
    <>
      <path d="M5 8h14l-1 12H6L5 8Z" />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
    </>
  ),
  flecha: <path d="M5 12h14m-5-5 5 5-5 5" />,
  precio: (
    <>
      <path d="M3 12V4h8l9 9-8 8-9-9Z" />
      <circle cx="7.5" cy="8.5" r="1.3" />
    </>
  ),
  caja: (
    <>
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
      <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
    </>
  ),
  grilla: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.2" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" />
    </>
  ),
  lista: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <circle cx="4.5" cy="6" r=".8" />
      <circle cx="4.5" cy="12" r=".8" />
      <circle cx="4.5" cy="18" r=".8" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  tarjeta: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="M3 10h18M7 15h4" />
    </>
  ),
  candado: (
    <>
      <rect x="5" y="11" width="14" height="9.5" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  cruz: <path d="M6 6l12 12M18 6 6 18" />,

  // --- Categorías ---
  cartas: (
    <>
      <rect x="8" y="4" width="11" height="15" rx="1.6" transform="rotate(12 13.5 11.5)" />
      <path d="M8.6 5.6 5 6.7a1.5 1.5 0 0 0-1 1.9l3.6 11.6a1.5 1.5 0 0 0 1.8 1l2.6-.8" />
    </>
  ),
  estrategia: (
    <>
      <path d="M7 4h2v2h2V4h2v2h2V4h2v4l-2 2v6l2 2v2H7v-2l2-2v-6L7 8V4Z" />
    </>
  ),
  familiar: (
    <>
      <circle cx="8.5" cy="8" r="3" />
      <circle cx="16.5" cy="9.5" r="2.5" />
      <path d="M3 20c0-3.3 2.5-5.5 5.5-5.5S14 16.7 14 20" />
      <path d="M14.8 15.2c.5-.2 1.1-.3 1.7-.3 2.5 0 4.5 1.9 4.5 5.1" />
    </>
  ),
  party: (
    <>
      <path d="m4 20 4.5-12 7.5 7.5L4 20Z" />
      <path d="M14 4.5c.5 1.5-.2 2.6-1.5 3M19.5 10c-1.5-.5-2.6.2-3 1.5M17 4l.6 1.4M20 7l-1.4.6" />
    </>
  ),
  dado: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <circle cx="8.5" cy="8.5" r=".9" />
      <circle cx="15.5" cy="15.5" r=".9" />
      <circle cx="12" cy="12" r=".9" />
    </>
  ),
};

function Icono({ nombre, tamanio = 20, grosor = 1.8 }) {
  return (
    <svg
      className="icono"
      width={tamanio}
      height={tamanio}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={grosor}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {DIBUJOS[nombre] ?? DIBUJOS.dado}
    </svg>
  );
}

export default Icono;
