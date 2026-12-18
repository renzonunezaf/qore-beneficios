/**
 * Bloque de la ficha de detalle: tarjeta con título, ícono y contenido.
 * `orden` define su posición en el celular (en escritorio manda la columna).
 */
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import estilos from './Seccion.module.css';

interface Props {
  titulo: string;
  Icono: LucideIcon;
  orden: number;
  ayuda?: string;
  /** Resalta el bloque (p. ej. "Lo que debes saber"). */
  destacada?: boolean;
  /** Acción a la derecha del título. */
  accion?: ReactNode;
  children: ReactNode;
}

export function Seccion({ titulo, Icono, orden, ayuda, destacada, accion, children }: Props) {
  return (
    <section className={`${estilos.seccion} aparece`} data-destacada={destacada} style={{ order: orden }}>
      <header className={estilos.cabecera}>
        <h2 className={estilos.titulo}>
          <Icono size={18} aria-hidden />
          {titulo}
        </h2>
        {accion}
      </header>
      {ayuda && <p className={estilos.ayuda}>{ayuda}</p>}
      <div className={estilos.contenido}>{children}</div>
    </section>
  );
}
