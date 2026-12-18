/**
 * Barra de la calculadora: monto de la cuenta y personas (opcional).
 * Los campos mantienen el texto que se escribe y comunican el número ya interpretado.
 */
import { useEffect, useId, useState } from 'react';
import { Calculator, X } from 'lucide-react';
import { LIMITES_CALCULADORA, TEXTOS_CALCULADORA as T } from '@/config/calculadora';
import estilos from './BarraCalculadora.module.css';

interface Props {
  monto: number | null;
  personas: number | null;
  setMonto: (monto: number | null) => void;
  setPersonas: (personas: number | null) => void;
  limpiar: () => void;
  /** Muestra la nota sobre qué supone el cálculo. */
  conNota?: boolean;
  /** "menu": dentro de un panel (sin marco ni ícono, los campos usan todo el ancho). */
  variante?: 'barra' | 'menu';
}

/** Interpreta "1,234.5" o "1234,5" como número; vacío → null. */
function aNumero(texto: string): number | null {
  const limpio = texto.replace(/\s/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '');
  if (!limpio) return null;
  const n = Number(limpio);
  return Number.isFinite(n) ? n : null;
}

/** Campo numérico que conserva lo escrito mientras se edita. */
function CampoNumero({
  valor,
  alCambiar,
  etiqueta,
  ayuda,
  prefijo,
  ancho,
  decimales,
}: {
  valor: number | null;
  alCambiar: (n: number | null) => void;
  etiqueta: string;
  ayuda: string;
  prefijo?: string;
  ancho: 'amplio' | 'corto';
  decimales: boolean;
}) {
  const id = useId();
  const [texto, setTexto] = useState(valor === null ? '' : String(valor));

  // Sincroniza si el valor cambia desde fuera (otra pantalla, "Quitar monto", tope máximo).
  // Depende solo de `valor` a propósito: mientras se escribe, el texto manda.
  useEffect(() => {
    if (aNumero(texto) !== valor) setTexto(valor === null ? '' : String(valor));
  }, [valor]);

  return (
    <div className={estilos.campo} data-ancho={ancho}>
      <label htmlFor={id} className={estilos.etiqueta}>
        {etiqueta}
      </label>
      <div className={estilos.entrada}>
        {prefijo && <span className={estilos.prefijo}>{prefijo}</span>}
        <input
          id={id}
          type="text"
          inputMode={decimales ? 'decimal' : 'numeric'}
          autoComplete="off"
          placeholder="—"
          title={ayuda}
          value={texto}
          onChange={(e) => {
            const nuevo = e.target.value.replace(decimales ? /[^\d.,\s]/g : /\D/g, '');
            setTexto(nuevo);
            alCambiar(aNumero(nuevo));
          }}
        />
      </div>
    </div>
  );
}

export function BarraCalculadora({ monto, personas, setMonto, setPersonas, limpiar, conNota = true, variante = 'barra' }: Props) {
  return (
    <section className={estilos.barra} data-variante={variante} aria-label={T.titulo}>
      <div className={estilos.fila}>
        <span className={estilos.icono} aria-hidden>
          <Calculator size={18} />
        </span>
        <CampoNumero
          valor={monto}
          alCambiar={setMonto}
          etiqueta={T.monto}
          ayuda={T.montoAyuda}
          prefijo="S/"
          ancho="amplio"
          decimales={false}
        />
        <CampoNumero
          valor={personas}
          alCambiar={setPersonas}
          etiqueta={T.personas}
          ayuda={`${T.personasAyuda} (máx. ${LIMITES_CALCULADORA.personasMaximo})`}
          ancho="corto"
          decimales={false}
        />
        {/* Siempre ocupa su lugar (invisible si no hay nada que limpiar): así los campos no se
            mueven al escribir el primer dígito. */}
        <button
          type="button"
          className={estilos.limpiar}
          onClick={limpiar}
          data-oculto={monto === null && personas === null}
          disabled={monto === null && personas === null}
        >
          <X size={14} aria-hidden />
          {T.limpiar}
        </button>
      </div>
      {conNota && monto !== null && <p className={estilos.nota}>{T.supuesto}</p>}
    </section>
  );
}
