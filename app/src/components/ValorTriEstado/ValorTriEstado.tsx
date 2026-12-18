/**
 * Valor tri-estado con ícono: Sí (permitido/exigido), No, No indica.
 *
 * `textoFalso` permite precisar qué significa `false` en cada campo: en medios de pago
 * y requisitos el procesador marca `false` cuando el texto no lo menciona.
 */
import { Check, Minus, X } from 'lucide-react';
import { textoTriEstado } from '@/lib/triEstado';
import type { TriEstado } from '@/types/beneficio';
import estilos from './ValorTriEstado.module.css';

interface Props {
  valor: TriEstado;
  textoFalso?: string;
}

export function ValorTriEstado({ valor, textoFalso }: Props) {
  const Icono = valor === null ? Minus : valor ? Check : X;
  return (
    <span className={estilos.valor} data-estado={valor === null ? 'nulo' : String(valor)}>
      <Icono size={13} strokeWidth={2.4} aria-hidden />
      {valor === false && textoFalso ? textoFalso : textoTriEstado(valor)}
    </span>
  );
}
