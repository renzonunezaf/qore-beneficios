/**
 * Texto atenuado para datos que el dataset no trae ("No indica", "Ficha no publicada…").
 * Se distingue sin parecer un error.
 */
import { SIN_DATO } from '@/config/textos';
import estilos from './NoIndica.module.css';

interface Props {
  texto?: string;
}

export function NoIndica({ texto = SIN_DATO.noIndica }: Props) {
  return <span className={estilos.noIndica}>{texto}</span>;
}
