/**
 * Accesos directos en la tarjeta: la carta del restaurante y su WhatsApp, para no tener
 * que abrir la ficha. Solo aparecen si la investigación los encontró.
 */
import { BookOpen } from 'lucide-react';
import { IconoWhatsapp } from '@/components/IconoWhatsapp/IconoWhatsapp';
import { TEXTOS_LISTADO } from '@/config/listado';
import { enlaceWhatsapp, investigadoDe, whatsappPrincipal } from '@/lib/contactoInvestigado';
import type { Beneficio } from '@/types/beneficio';
import estilos from './AccesosRapidos.module.css';

export function AccesosRapidos({ beneficio }: { beneficio: Beneficio }) {
  const { contacto } = investigadoDe(beneficio);
  const carta = contacto?.carta ?? null;
  const wsp = contacto ? whatsappPrincipal(contacto.telefonos) : null;
  if (!carta && !wsp) return null;
  const T = TEXTOS_LISTADO.accesos;
  return (
    <div className={estilos.accesos}>
      {carta && (
        <a href={carta.url} target="_blank" rel="noreferrer" title={carta.oficial ? T.carta : T.cartaNoOficial}>
          <BookOpen size={13} aria-hidden />
          {T.carta}
        </a>
      )}
      {wsp && (
        <a className={estilos.whatsapp} href={enlaceWhatsapp(wsp.numero)} target="_blank" rel="noreferrer" title={T.whatsappAyuda}>
          <IconoWhatsapp size={14} />
          {T.whatsapp}
        </a>
      )}
    </div>
  );
}
