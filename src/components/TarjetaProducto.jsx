/* ==========================================================================
   TarjetaProducto
   --------------------------------------------------------------------------
   Cubre tres puntos del enunciado:

   - "Visualización de productos disponibles con fotografía y precio".
   - "Al seleccionar alguno de los productos, dirigirá al detalle del mismo":
     toda la tarjeta es un Link al detalle.
   - "En caso de que el producto no tenga stock, deberá estar indicado y no se
     podrá agregarlo al carrito": si available es false mostramos la cinta de
     AGOTADO, el aviso "Sin stock" y el botón queda deshabilitado.

   Es un componente "tonto": no pide datos ni decide nada. Recibe todo por
   props y avisa para arriba cuando el usuario toca el botón. Eso es el flujo
   unidireccional de React: el padre manda los datos, el hijo avisa los eventos.
   ========================================================================== */

import { Link } from 'react-router-dom';
import Icono from './Icono';
import { precio, primeraImagen } from '../formato';

function TarjetaProducto({ producto, alAgregar, motivoNoPuedeComprar, agregando, indice = 0 }) {
  const imagen = primeraImagen(producto);
  const tieneDescuento = producto.discount > 0;
  const agotado = !producto.available;

  // El click del botón no tiene que abrir el detalle: el botón está adentro
  // del Link, así que le cortamos la propagación del evento.
  function agregar(evento) {
    evento.preventDefault();
    evento.stopPropagation();
    alAgregar(producto);
  }

  return (
    // --indice escalona la animación de entrada: cada tarjeta aparece un poco
    // después que la anterior, como si se fueran repartiendo cartas.
    <article
      className={`tarjeta-producto entrada ${agotado ? 'agotado' : ''}`}
      style={{ '--indice': indice }}
    >
      <Link to={`/productos/${producto.id}`} className="tarjeta-producto-link">
        <div className="tarjeta-producto-imagen">
          {imagen ? (
            <img src={imagen} alt={producto.name} loading="lazy" />
          ) : (
            // Un producto siempre debería tener foto (el backend lo exige al
            // darlo de alta), pero si por algún motivo no llega ninguna,
            // mostramos un marcador en vez de una imagen rota.
            <div className="imagen-faltante" aria-hidden="true">
              {'\u{1F3B2}'}
            </div>
          )}

          {/* Sobre la tapa va UNA sola etiqueta, la más importante para el
              que compra: agotado, después la oferta, después si quedan pocos.
              Si no hay nada que avisar, mostramos la categoría. */}
          <div className="tarjeta-producto-etiquetas">
            {agotado ? (
              <span className="etiqueta etiqueta-agotado">Agotado</span>
            ) : tieneDescuento ? (
              <span className="etiqueta etiqueta-oferta">-{producto.discount}%</span>
            ) : producto.stock <= 5 ? (
              <span className="etiqueta etiqueta-poco">¡Quedan {producto.stock}!</span>
            ) : (
              <span className="etiqueta etiqueta-categoria">{producto.categoryDescription}</span>
            )}
          </div>
        </div>

        <div className="tarjeta-producto-datos">
          <span className="etiqueta etiqueta-categoria etiqueta-mini">
            {producto.categoryDescription}
          </span>

          <div className="tarjeta-producto-titulo">
            <h3 className="tarjeta-producto-nombre">{producto.name}</h3>
            {/* "En caso de que el producto no tenga stock, deberá estar
                indicado": lo decimos con texto y no solo con el color. */}
            <span className={`estado-stock ${agotado ? 'sin-stock' : ''}`}>
              <Icono nombre={agotado ? 'cruz' : 'check'} tamanio={13} grosor={2.4} />
              {agotado ? 'Sin stock' : 'En stock'}
            </span>
          </div>

          <div className="tarjeta-producto-precio">
            <strong>{precio(producto.finalPrice)}</strong>
            {tieneDescuento && (
              <span className="precio-tachado">{precio(producto.price)}</span>
            )}
          </div>
        </div>
      </Link>

      <div className="tarjeta-producto-accion">
        <button
          type="button"
          className={`boton boton-ancho ${agregando ? 'agregando' : ''}`}
          onClick={agregar}
          disabled={agotado || agregando}
        >
          <Icono nombre="carrito" />
          {agregando ? 'Agregando...' : 'Agregar al carrito'}
        </button>

        {/* Al visitante sin cuenta no le escondemos el botón: lo dejamos tocar
            y el padre lo manda al login. Es menos frustrante que no entender
            por qué no puede comprar. El motivo lo decide el padre, porque no
            es el mismo para un visitante que para la cuenta de la tienda. */}
        {motivoNoPuedeComprar && (
          <p className="texto-chico texto-gris sin-margen centrado" style={{ marginTop: '.4rem' }}>
            {motivoNoPuedeComprar}
          </p>
        )}
      </div>
    </article>
  );
}

export default TarjetaProducto;
