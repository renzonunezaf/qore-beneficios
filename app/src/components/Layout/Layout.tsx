/**
 * Estructura común de todas las pantallas: encabezado, contenido y navegación inferior (celular).
 */
import { Outlet, ScrollRestoration } from 'react-router';
import { AvisoRenovacion } from '@/components/AvisoRenovacion/AvisoRenovacion';
import { Encabezado } from '@/components/Encabezado/Encabezado';
import { FondoAnimado } from '@/components/FondoAnimado/FondoAnimado';
import { CARGA } from '@/lib/datos';
import { Navegacion } from '@/components/Navegacion/Navegacion';
import { SelectorNivel } from '@/components/SelectorNivel/SelectorNivel';
import { SelectorTema } from '@/components/SelectorTema/SelectorTema';
import { useNivel } from '@/hooks/useNivel';
import { useTema } from '@/hooks/useTema';
import estilos from './Layout.module.css';

export function Layout() {
  const { opcion, setOpcion } = useTema();
  const [nivel, setNivel] = useNivel();

  return (
    <>
      <FondoAnimado />
      <Encabezado
        navegacion={<Navegacion variante="superior" />}
        acciones={
          <>
            <SelectorNivel valor={nivel} alCambiar={setNivel} />
            <SelectorTema valor={opcion} alCambiar={setOpcion} />
          </>
        }
      />
      <main className={estilos.principal}>
        {CARGA.ok && <AvisoRenovacion beneficios={CARGA.dataset.beneficios} />}
        <Outlet />
      </main>
      <nav aria-label="Navegación principal">
        <Navegacion variante="inferior" />
      </nav>
      {/*
        Al volver (atrás) a una pantalla se recupera el punto donde estaba el usuario; al
        abrir una nueva se empieza arriba. La clave incluye la búsqueda: cada combinación de
        filtros del listado recuerda su propia posición.
      */}
      <ScrollRestoration getKey={(l) => l.pathname + l.search} />
    </>
  );
}
