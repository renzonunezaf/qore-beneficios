/**
 * Elegir el punto de partida de "Más cercano": un mapa con un pin fijo al centro (se mueve el
 * mapa con el dedo o el mouse; tocar un punto lo centra), búsqueda de direcciones y la opción
 * de volver al GPS. Se carga solo al abrirlo (Leaflet no entra en el paquete principal).
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, MapPin, Search } from 'lucide-react';
import { Boton } from '@/components/Boton/Boton';
import { Cajon } from '@/components/Cajon/Cajon';
import { TEXTOS_UBICACION as T, UBICACION as U } from '@/config/ubicacion';
import { dentroDeZona, type Origen } from '@/lib/origen';
import type { Coordenadas } from '@/types/lugares';
import estilos from './SelectorUbicacion.module.css';

interface Props {
  abierto: boolean;
  alCerrar: () => void;
  /** Dónde centrar el mapa al abrir (el punto actual, si hay). */
  inicial: Coordenadas | null;
  alElegir: (o: Origen) => void;
}

interface Resultado {
  nombre: string;
  coordenadas: Coordenadas;
}

export default function SelectorUbicacion({ abierto, alCerrar, inicial, alElegir }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const [consulta, setConsulta] = useState('');
  const [resultados, setResultados] = useState<Resultado[] | null>(null);
  const [estadoBusqueda, setEstadoBusqueda] = useState<'inactiva' | 'buscando' | 'error'>('inactiva');
  const [fuera, setFuera] = useState(false);

  // Crea el mapa al abrir (el <dialog> ya tiene tamaño) y lo destruye al cerrar.
  useEffect(() => {
    if (!abierto || !contenedor.current) return;
    const centro = inicial ?? U.centroInicial;
    const m = L.map(contenedor.current, {
      center: [centro.lat, centro.lng],
      zoom: U.zoomInicial,
      minZoom: U.zoomMinimo,
      maxZoom: U.zoomMaximo,
      maxBounds: [
        [U.limites.sur, U.limites.oeste],
        [U.limites.norte, U.limites.este],
      ],
    });
    L.tileLayer(U.mapa.teselas, { attribution: U.mapa.atribucion, maxZoom: U.zoomMaximo }).addTo(m);
    // Tocar un punto lo lleva bajo el pin.
    m.on('click', (e: L.LeafletMouseEvent) => m.panTo(e.latlng));
    m.on('moveend', () => setFuera(!dentroDeZona(aCoordenadas(m.getCenter()))));
    mapa.current = m;
    // El cajón entra con una animación: recalcular el tamaño cuando termine.
    const t = window.setTimeout(() => m.invalidateSize(), 350);
    return () => {
      window.clearTimeout(t);
      m.remove();
      mapa.current = null;
    };
    // Solo al abrir: `inicial` no debe recentrar el mapa mientras se usa.
  }, [abierto]);

  const buscar = async (e: FormEvent) => {
    e.preventDefault();
    const q = consulta.trim();
    if (!q) return;
    setEstadoBusqueda('buscando');
    setResultados(null);
    try {
      const url = new URL(U.busqueda.url);
      url.search = new URLSearchParams({
        q,
        format: 'jsonv2',
        countrycodes: U.busqueda.pais,
        limit: String(U.busqueda.resultados),
        'accept-language': 'es',
        // Prioriza Lima sin excluir el resto del país.
        viewbox: '-77.2,-11.7,-76.7,-12.55',
      }).toString();
      const r = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      if (!r.ok) throw new Error(String(r.status));
      const lista = (await r.json()) as { display_name?: string; lat?: string; lon?: string }[];
      const validos = lista
        .map((x) => ({ nombre: x.display_name ?? '', coordenadas: { lat: Number(x.lat), lng: Number(x.lon) } }))
        .filter((x) => x.nombre && dentroDeZona(x.coordenadas));
      setResultados(validos);
      setEstadoBusqueda('inactiva');
      if (validos.length === 1) irA(validos[0]!.coordenadas);
    } catch {
      setEstadoBusqueda('error');
    }
  };

  const irA = (c: Coordenadas) => mapa.current?.setView([c.lat, c.lng], 17);

  const usarPunto = () => {
    const m = mapa.current;
    if (!m) return;
    const c = aCoordenadas(m.getCenter());
    if (!dentroDeZona(c)) return;
    alElegir({ modo: 'manual', coordenadas: c });
    alCerrar();
  };

  return (
    <Cajon
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={T.titulo}
      ancho="amplio"
      pie={
        <div className={estilos.pie}>
          <Boton
            variante="secundario"
            icono={<Crosshair size={16} aria-hidden />}
            onClick={() => {
              alElegir({ modo: 'gps' });
              alCerrar();
            }}
          >
            {T.usarGps}
          </Boton>
          <Boton variante="primario" icono={<MapPin size={16} aria-hidden />} onClick={usarPunto} disabled={fuera}>
            {T.usarPunto}
          </Boton>
        </div>
      }
    >
      <form className={estilos.busqueda} onSubmit={buscar} role="search">
        <input
          type="search"
          value={consulta}
          onChange={(e) => setConsulta(e.target.value)}
          placeholder={T.buscarPlaceholder}
          aria-label={T.buscarPlaceholder}
          enterKeyHint="search"
        />
        <button type="submit" aria-label={T.buscar} disabled={estadoBusqueda === 'buscando'}>
          <Search size={16} aria-hidden />
        </button>
      </form>
      {estadoBusqueda === 'buscando' && <p className={estilos.nota}>{T.buscando}</p>}
      {estadoBusqueda === 'error' && <p className={estilos.nota} data-error>{T.errorBusqueda}</p>}
      {resultados?.length === 0 && <p className={estilos.nota}>{T.sinResultados}</p>}
      {resultados && resultados.length > 1 && (
        <ul className={estilos.resultados}>
          {resultados.map((r) => (
            <li key={`${r.coordenadas.lat},${r.coordenadas.lng}`}>
              <button
                type="button"
                onClick={() => {
                  irA(r.coordenadas);
                  setResultados(null);
                }}
              >
                {r.nombre}
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className={estilos.nota}>{T.ayuda}</p>
      <div className={estilos.marco}>
        <div ref={contenedor} className={estilos.mapa} />
        {/* Pin fijo al centro: lo que queda debajo es el punto elegido. */}
        <div className={estilos.pin} aria-hidden>
          <MapPin size={40} strokeWidth={2.2} />
        </div>
      </div>
      {fuera && <p className={estilos.nota} data-error>{T.fueraDeZona}</p>}
    </Cajon>
  );
}

const aCoordenadas = (p: L.LatLng): Coordenadas => ({ lat: p.lat, lng: p.lng });
