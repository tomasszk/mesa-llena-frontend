/* ==========================================================================
   Pago (segundo paso de la compra)
   --------------------------------------------------------------------------
   Cubre del enunciado:
   - "Realizar el checkout del carrito con el correspondiente cálculo
     automático del total de la compra".
   - "Una vez realizado el checkout (sin procesamiento de pago), se descontará
     el stock de dicho producto. Se deberá validar si cuenta con el stock".

   El enunciado dice "sin procesamiento de pago", así que el pago es SIMULADO:
   no se cobra nada. Pero funciona de punta a punta como uno real:
   - el comprador elige crédito o débito, carga la tarjeta y las cuotas;
   - el frontend valida lo que puede para avisarle rápido si se equivocó;
   - el backend vuelve a validar todo (es la validación que cuenta), "cobra"
     con una pasarela simulada y recién ahí crea la orden y descuenta stock;
   - si la tarjeta se rechaza, no se crea la orden ni se toca el stock.

   De la tarjeta, el backend guarda solo la marca y los últimos 4 números. El
   número completo y el código de seguridad no se guardan en ningún lado: ni
   en la base de datos, ni en el localStorage, ni en el store de Redux (los
   datos de la tarjeta son estado local de este formulario y se borran
   después de pagar).

   Con Redux: el carrito sale del carritoSlice y el pago es el thunk "pagar"
   del ordenesSlice, que guarda si está procesando, el error y si la tarjeta
   fue rechazada. Cuando el pago sale bien, el carritoSlice se vacía solo
   (escucha la acción pagar.fulfilled).
   ========================================================================== */

import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import Aviso from '../components/Aviso';
import Cargando from '../components/Cargando';
import Icono from '../components/Icono';
import PasosCompra from '../components/PasosCompra';
import TarjetaVisual from '../components/TarjetaVisual';
import Vacio from '../components/Vacio';
import { precio } from '../formato';
import { cargarCarrito } from '../store/carritoSlice';
import { limpiarErrorPago, pagar as pagarThunk } from '../store/ordenesSlice';
import {
  detectarMarca,
  estaVencida,
  formatearVencimiento,
  largoCodigo,
  leerVencimiento,
  pasaLuhn,
  soloDigitos,
  agruparNumero,
} from '../tarjeta';

/** Las cuotas sin interés que se ofrecen con crédito (las mismas que acepta el backend). */
const OPCIONES_CUOTAS = [1, 3, 6, 12];

const TARJETA_VACIA = {
  numero: '', // solo dígitos; los espacios se agregan al mostrarlo
  titular: '',
  vencimiento: '', // "MM/AA"
  codigo: '',
};

function Pagar() {
  const { datos: carrito, cargando, error: errorCarrito } = useSelector((state) => state.carrito);
  const {
    pagando: procesando,
    errorPago: error,
    pagoRechazado: rechazado,
  } = useSelector((state) => state.ordenes);
  const dispatch = useDispatch();
  const navegar = useNavigate();

  // Al entrar, borramos el resultado de un intento de pago anterior.
  useEffect(() => {
    dispatch(limpiarErrorPago());
  }, [dispatch]);

  // --- Lo que carga el comprador ---
  const [medio, setMedio] = useState('CREDIT_CARD');
  const [tarjeta, setTarjeta] = useState(TARJETA_VACIA);
  const [cuotas, setCuotas] = useState(1);

  // Con el foco en el código de seguridad, el dibujo muestra el dorso.
  const [mostrarDorso, setMostrarDorso] = useState(false);

  // Un mensaje por campo, de la validación del formulario.
  const [errores, setErrores] = useState({});

  const marca = detectarMarca(tarjeta.numero);

  /* ------------------------------------------------------------------
     Handlers de los campos. Cada uno limpia lo que se escribe para que el
     estado tenga siempre el formato correcto (por ejemplo, solo dígitos).
     ------------------------------------------------------------------ */

  function cambiar(campo, valor) {
    setTarjeta({ ...tarjeta, [campo]: valor });
    // Al corregir un campo le sacamos el error, así no queda en rojo.
    if (errores[campo]) setErrores({ ...errores, [campo]: '' });
  }

  function cambiarNumero(evento) {
    const digitos = soloDigitos(evento.target.value);
    // American Express tiene 15 dígitos; el resto, 16.
    const largoMaximo = detectarMarca(digitos) === 'AMEX' ? 15 : 16;
    cambiar('numero', digitos.slice(0, largoMaximo));
  }

  function cambiarTitular(evento) {
    // Solo letras (con tildes y ñ), espacios, puntos y apóstrofos.
    cambiar('titular', evento.target.value.replace(/[^a-zA-ZÀ-ÿ\s.']/g, ''));
  }

  function cambiarVencimiento(evento) {
    cambiar('vencimiento', formatearVencimiento(evento.target.value));
  }

  function cambiarCodigo(evento) {
    cambiar('codigo', soloDigitos(evento.target.value).slice(0, largoCodigo(marca)));
  }

  function elegirMedio(medioNuevo) {
    setMedio(medioNuevo);
    // Con débito se paga en una sola cuota.
    if (medioNuevo === 'DEBIT_CARD') setCuotas(1);
  }

  /** Devuelve un objeto con un mensaje por cada campo que está mal. */
  function validar() {
    const nuevos = {};

    if (!tarjeta.numero) nuevos.numero = 'Ingresá el número de la tarjeta.';
    else if (tarjeta.numero.length < 13 || !pasaLuhn(tarjeta.numero))
      nuevos.numero = 'El número de tarjeta no es válido. Revisá que esté bien escrito.';

    if (tarjeta.titular.trim().length < 3)
      nuevos.titular = 'Escribí el nombre como figura en la tarjeta.';

    const vencimiento = leerVencimiento(tarjeta.vencimiento);
    if (!vencimiento || vencimiento.mes < 1 || vencimiento.mes > 12)
      nuevos.vencimiento = 'Usá el formato MM/AA, por ejemplo 08/29.';
    else if (estaVencida(vencimiento)) nuevos.vencimiento = 'La tarjeta está vencida.';

    const largo = largoCodigo(marca);
    if (tarjeta.codigo.length !== largo)
      nuevos.codigo = `El código de seguridad tiene ${largo} dígitos.`;

    return nuevos;
  }

  /* ------------------------------------------------------------------
     El pago. Si sale bien, el backend ya creó la orden, descontó el stock
     y vació el carrito: lo reflejamos acá y vamos al comprobante.
     ------------------------------------------------------------------ */
  async function pagar(evento) {
    // Sin esto el navegador recargaría la página al mandar el formulario.
    evento.preventDefault();

    const encontrados = validar();
    setErrores(encontrados);
    if (Object.values(encontrados).some(Boolean)) return;

    const { mes, anio } = leerVencimiento(tarjeta.vencimiento);

    // Es el body de la CheckoutRequest del backend.
    const accion = await dispatch(
      pagarThunk({
        paymentMethod: medio,
        cardHolder: tarjeta.titular.trim(),
        cardNumber: tarjeta.numero,
        expiryMonth: mes,
        expiryYear: anio,
        cvv: tarjeta.codigo,
        installments: cuotas,
      }),
    );

    // Si falló, subimos la pantalla para que se vea el cartel del error, que
    // está arriba de todo (el botón de pagar queda abajo).
    if (!pagarThunk.fulfilled.match(accion)) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // pagarThunk.fulfilled.match(accion) dice si el thunk terminó bien.
    if (pagarThunk.fulfilled.match(accion)) {
      // Borramos los datos de la tarjeta de la memoria apenas se usan.
      setTarjeta(TARJETA_VACIA);

      // Al comprobante. El state le avisa que venimos de pagar, para que
      // muestre el cartel de "pago aprobado".
      navegar(`/mis-compras/${accion.payload.id}`, { state: { recienComprada: true } });
    } else if (accion.payload?.status === 402) {
      // La pasarela rechazó la tarjeta: el carrito sigue igual, que pruebe
      // con otra. Borramos el código de seguridad, como hace cualquier tienda.
      setTarjeta({ ...tarjeta, codigo: '' });
    } else {
      // Puede ser un problema de stock (alguien se llevó las últimas
      // unidades mientras pagaba): recargamos el carrito para que el
      // resumen muestre lo que hay de verdad.
      dispatch(cargarCarrito());
    }
  }

  /* ---------------------------------------------------------------- */

  // Si todavía no llegó el carrito (por ejemplo, después de un F5), esperamos.
  if (cargando || (!carrito && !errorCarrito)) {
    return (
      <div className="contenedor">
        <Cargando texto="Preparando el pago..." />
      </div>
    );
  }

  const items = carrito?.items ?? [];

  if (items.length === 0) {
    return (
      <div className="contenedor">
        <Vacio
          icono={'\u{1F6D2}'}
          titulo="No hay nada para pagar"
          accion={
            <Link to="/" className="boton">
              Ver el catálogo
            </Link>
          }
        >
          Tu carrito está vacío. Agregá algún juego y volvé.
        </Vacio>
      </div>
    );
  }

  const hayProblemaDeStock = items.some((item) => item.quantity > item.stock);
  const total = Number(carrito.total);

  return (
    <div className="contenedor">
      <PasosCompra actual={2} />

      <div className="encabezado-pagina">
        <div>
          <h1>Pago</h1>
          <p>Elegí cómo querés pagar y cargá los datos de tu tarjeta.</p>
        </div>
        <Link to="/carrito" className="boton boton-borde">
          Volver al carrito
        </Link>
      </div>

      {/* Pago rechazado: lo mostramos aparte y bien visible */}
      {rechazado ? (
        <div className="pago-rechazado" role="alert">
          <span className="pago-rechazado-icono" aria-hidden="true">
            <Icono nombre="cruz" tamanio={22} grosor={2.6} />
          </span>
          <div>
            <strong>No pudimos cobrar con esta tarjeta</strong>
            <p className="sin-margen">{error}</p>
          </div>
        </div>
      ) : (
        <Aviso tipo="error" alCerrar={() => dispatch(limpiarErrorPago())}>
          {error}
        </Aviso>
      )}

      {hayProblemaDeStock && (
        <Aviso tipo="error">
          Hay productos con más unidades de las que quedan en stock.{' '}
          <Link to="/carrito">Volvé al carrito</Link> para ajustar las cantidades.
        </Aviso>
      )}

      <div className="pago">
        {/* ---------------- Formulario ---------------- */}
        <form className="pago-formulario panel" onSubmit={pagar} noValidate>
          <fieldset className="pago-medios">
            <legend className="pago-titulo">Medio de pago</legend>

            {[
              { valor: 'CREDIT_CARD', texto: 'Tarjeta de crédito', detalle: 'Hasta 12 cuotas sin interés' },
              { valor: 'DEBIT_CARD', texto: 'Tarjeta de débito', detalle: 'En un solo pago' },
            ].map((opcion) => (
              <label
                key={opcion.valor}
                className={`pago-medio ${medio === opcion.valor ? 'elegido' : ''}`}
              >
                <input
                  type="radio"
                  name="medio"
                  value={opcion.valor}
                  checked={medio === opcion.valor}
                  onChange={() => elegirMedio(opcion.valor)}
                />
                <Icono nombre="tarjeta" tamanio={24} />
                <span>
                  <strong>{opcion.texto}</strong>
                  <span className="texto-chico texto-gris">{opcion.detalle}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <div className="pago-tarjeta">
            <TarjetaVisual
              numero={tarjeta.numero}
              titular={tarjeta.titular}
              vencimiento={tarjeta.vencimiento}
              codigo={tarjeta.codigo}
              marca={marca}
              mostrarDorso={mostrarDorso}
            />

            <div className="pago-campos">
              <div className={`campo ${errores.numero ? 'campo-invalido' : ''}`}>
                <label htmlFor="numero">Número de tarjeta</label>
                <input
                  id="numero"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  placeholder="1234 5678 9012 3456"
                  value={agruparNumero(tarjeta.numero)}
                  onChange={cambiarNumero}
                />
                {errores.numero && <p className="error-campo">{errores.numero}</p>}
              </div>

              <div className={`campo ${errores.titular ? 'campo-invalido' : ''}`}>
                <label htmlFor="titular">Nombre del titular</label>
                <input
                  id="titular"
                  autoComplete="cc-name"
                  placeholder="Como figura en la tarjeta"
                  value={tarjeta.titular}
                  onChange={cambiarTitular}
                  maxLength={60}
                />
                {errores.titular && <p className="error-campo">{errores.titular}</p>}
              </div>

              <div className="fila-campos">
                <div className={`campo ${errores.vencimiento ? 'campo-invalido' : ''}`}>
                  <label htmlFor="vencimiento">Vencimiento</label>
                  <input
                    id="vencimiento"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    placeholder="MM/AA"
                    value={tarjeta.vencimiento}
                    onChange={cambiarVencimiento}
                  />
                  {errores.vencimiento && <p className="error-campo">{errores.vencimiento}</p>}
                </div>

                <div className={`campo ${errores.codigo ? 'campo-invalido' : ''}`}>
                  <label htmlFor="codigo">Código de seguridad</label>
                  <input
                    id="codigo"
                    type="password"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    placeholder={marca === 'AMEX' ? '4 dígitos' : '3 dígitos'}
                    value={tarjeta.codigo}
                    onChange={cambiarCodigo}
                    onFocus={() => setMostrarDorso(true)}
                    onBlur={() => setMostrarDorso(false)}
                  />
                  {errores.codigo && <p className="error-campo">{errores.codigo}</p>}
                </div>
              </div>

              {medio === 'CREDIT_CARD' && (
                <div className="campo">
                  <label htmlFor="cuotas">Cuotas</label>
                  <select
                    id="cuotas"
                    value={cuotas}
                    onChange={(e) => setCuotas(Number(e.target.value))}
                  >
                    {OPCIONES_CUOTAS.map((n) => (
                      <option key={n} value={n}>
                        {n === 1
                          ? `1 pago de ${precio(total)}`
                          : `${n} cuotas sin interés de ${precio(total / n)}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="boton boton-coral boton-ancho boton-grande"
            disabled={procesando || hayProblemaDeStock}
          >
            <Icono nombre="candado" />
            {procesando ? 'Procesando el pago...' : `Pagar ${precio(total)}`}
          </button>

          <p className="pago-simulado">
            <Icono nombre="candado" tamanio={16} />
            Pago simulado: no se hace ningún cobro real. De la tarjeta solo guardamos la marca y
            los últimos 4 números.
          </p>
        </form>

        {/* ---------------- Resumen ---------------- */}
        <aside className="carrito-resumen panel">
          <h2>Tu compra</h2>

          <ul className="resumen-lineas">
            {items.map((item) => (
              <li key={item.id}>
                <span className="texto-chico">
                  {item.productName}
                  <span className="texto-gris"> x{item.quantity}</span>
                </span>
                <span className="texto-chico numero">{precio(item.subtotal)}</span>
              </li>
            ))}
          </ul>

          <div className="resumen-total">
            <span>Total</span>
            {/* El total lo calcula el backend, no el frontend */}
            <strong>{precio(total)}</strong>
          </div>

          {cuotas > 1 && (
            <p className="texto-chico texto-gris sin-margen" style={{ textAlign: 'right' }}>
              {cuotas} cuotas sin interés de {precio(total / cuotas)}
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}

export default Pagar;
