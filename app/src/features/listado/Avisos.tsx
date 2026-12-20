/**
 * Indicadores compactos de calidad de datos para tarjetas y tabla:
 * ficha no publicada y alertas (con el detalle en el título emergente).
 */
import { FileX2, TriangleAlert } from 'lucide-react';
import { SIN_DATO } from '@/config/textos';
import { Insignia } from '@/components/Insignia/Insignia';
import type { Beneficio } from '@/types/beneficio';

/** Alerta que ya se comunica con la insignia "Ficha no publicada". */
const ES_ALERTA_DE_FICHA = /ficha no publicada/i;

/** Alertas sin la de "ficha no publicada" (esa se muestra aparte). */
export const sinAlertaDeFicha = (b: Beneficio): string[] =>
  b.alertas.filter((a) => !(ES_ALERTA_DE_FICHA.test(a) && !b.fichaPublicada));

export function Avisos({ beneficio: b }: { beneficio: Beneficio }) {
  const alertas = sinAlertaDeFicha(b);
  return (
    <>
      {!b.fichaPublicada && (
        <Insignia tono="sutil" icono={<FileX2 size={12} aria-hidden />} titulo={b.notaFicha ?? SIN_DATO.fichaNoPublicada}>
          Sin ficha
        </Insignia>
      )}
      {alertas.length > 0 && (
        <Insignia tono="alerta" icono={<TriangleAlert size={12} aria-hidden />} titulo={alertas.join('\n')}>
          {alertas.length} {alertas.length === 1 ? 'alerta' : 'alertas'}
        </Insignia>
      )}
    </>
  );
}
