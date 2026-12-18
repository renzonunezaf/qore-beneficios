/**
 * Botones de favorito (corazón) y "ya usado" (check) para tarjetas, tabla y ficha.
 */
import { CircleCheck, Heart } from 'lucide-react';
import { TEXTOS_MARCAS as T } from '@/config/marcas';
import type { AccionMarcas } from '@/hooks/useMarcas';
import { formatearFecha } from '@/lib/formato';
import estilos from './BotonesMarca.module.css';

interface Props {
  id: string;
  marcas: AccionMarcas;
  /** `flotante`: sobre la imagen de la tarjeta · `compacto`: tabla · `completo`: ficha, con texto. */
  variante: 'flotante' | 'compacto' | 'completo';
}

export function BotonesMarca({ id, marcas, variante }: Props) {
  const favorito = marcas.esFavorito(id);
  const fecha = marcas.fechaUso(id);
  const usado = fecha !== null;
  const conTexto = variante === 'completo';

  return (
    <div className={estilos.grupo} data-variante={variante}>
      <button
        type="button"
        className={estilos.boton}
        data-tipo="favorito"
        aria-pressed={favorito}
        title={favorito ? T.quitarFavorito : T.agregarFavorito}
        onClick={(e) => {
          e.stopPropagation();
          marcas.alternarFavorito(id);
        }}
      >
        <Heart size={15} aria-hidden fill={favorito ? 'currentColor' : 'none'} />
        <span className={conTexto ? undefined : 'sr-only'}>{T.favorito}</span>
      </button>
      <button
        type="button"
        className={estilos.boton}
        data-tipo="usado"
        aria-pressed={usado}
        title={usado ? `${T.usadoEl(formatearFecha(fecha))} · ${T.desmarcarUsado}` : T.marcarUsado}
        onClick={(e) => {
          e.stopPropagation();
          marcas.marcarUsado(id, usado ? null : undefined);
        }}
      >
        <CircleCheck size={15} aria-hidden />
        <span className={conTexto ? undefined : 'sr-only'}>{usado ? T.usadoEl(formatearFecha(fecha)) : T.marcarUsado}</span>
      </button>
    </div>
  );
}
