/**
 * Ubicación de la tarjeta: distritos de los locales en un botón propio (fácil de tocar). Al
 * tocarlo se abre una ventana con todos los locales, cada uno con su distrito y un enlace a
 * Google Maps. Sin locales conocidos, se muestra solo el texto (ciudades del catálogo).
 */
import { useMemo, useState } from 'react';
import { ChevronDown, MapPin } from 'lucide-react';
import { MAX_DISTRITOS_TARJETA } from '@/config/distritos';
import { TEXTOS_LISTADO } from '@/config/listado';
import { Cajon } from '@/components/Cajon/Cajon';
import { ListaLocales } from '@/components/ListaLocales/ListaLocales';
import { investigadoDe } from '@/lib/contactoInvestigado';
import { localesDe, textoUbicacion, ubicacionDe } from '@/lib/ubicacion';
import type { Beneficio } from '@/types/beneficio';
import estilos from './UbicacionTarjeta.module.css';

const T = TEXTOS_LISTADO.ubicacion;

export function UbicacionTarjeta({ beneficio: b }: { beneficio: Beneficio }) {
  const [abierta, setAbierta] = useState(false);
  const { ubicacion, locales } = useMemo(() => {
    const contacto = investigadoDe(b).contacto;
    return { ubicacion: ubicacionDe(b, contacto), locales: localesDe(contacto) };
  }, [b]);
  const texto = textoUbicacion(ubicacion, MAX_DISTRITOS_TARJETA);

  if (!locales.length) {
    return (
      <p className={estilos.texto} title={texto.completo}>
        <MapPin size={14} aria-hidden />
        <span>{texto.corto}</span>
      </p>
    );
  }

  return (
    <>
      <button
        type="button"
        className={estilos.boton}
        onClick={() => setAbierta(true)}
        title={texto.completo}
        aria-label={`${texto.completo}. ${T.abrir(locales.length)}`}
        aria-haspopup="dialog"
      >
        <MapPin size={15} aria-hidden />
        <span>{texto.corto}</span>
        <ChevronDown size={15} aria-hidden className={estilos.flecha} />
      </button>
      {abierta && (
        <Cajon abierto alCerrar={() => setAbierta(false)} titulo={T.titulo(b.comercio)}>
          <p className={estilos.ayuda}>{T.ayuda}</p>
          <ListaLocales comercio={b.comercio} locales={locales} abrirEnMaps={T.abrirEnMaps} conTiempos />
          {ubicacion.ciudades.length > 0 && (
            <p className={estilos.ayuda}>
              {T.tambienEn}: {ubicacion.ciudades.join(', ')}
            </p>
          )}
        </Cajon>
      )}
    </>
  );
}
