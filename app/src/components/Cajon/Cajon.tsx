/**
 * Panel modal que entra desde abajo (celular) o desde la derecha (escritorio).
 * Usa <dialog> nativo: atrapa el foco, se cierra con Esc y al tocar el velo.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import estilos from './Cajon.module.css';

interface Props {
  abierto: boolean;
  alCerrar: () => void;
  titulo: string;
  children: ReactNode;
  /** Zona fija inferior (p. ej. botón "Ver resultados"). */
  pie?: ReactNode;
  /** "amplio": más ancho en escritorio (p. ej. un mapa). */
  ancho?: 'normal' | 'amplio';
}

export function Cajon({ abierto, alCerrar, titulo, children, pie, ancho = 'normal' }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (abierto && !dialogo.open) dialogo.showModal();
    if (!abierto && dialogo.open) dialogo.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      className={estilos.cajon}
      data-ancho={ancho}
      aria-label={titulo}
      onClose={alCerrar}
      onClick={(e) => {
        // Un clic directo sobre el <dialog> (no su contenido) es un clic en el velo.
        if (e.target === e.currentTarget) alCerrar();
      }}
    >
      <div className={estilos.contenido}>
        <header className={estilos.cabecera}>
          <h2 className={estilos.titulo}>{titulo}</h2>
          <button type="button" className={estilos.cerrar} onClick={alCerrar} aria-label="Cerrar">
            <X size={18} aria-hidden />
          </button>
        </header>
        <div className={estilos.cuerpo}>{children}</div>
        {pie && <footer className={estilos.pie}>{pie}</footer>}
      </div>
    </dialog>
  );
}
