/**
 * Navegación principal: pestañas en el encabezado (escritorio) y barra inferior (celular).
 */
import { Columns3, LayoutGrid, PieChart, type LucideIcon } from 'lucide-react';
import { NavLink, useLocation } from 'react-router';
import { NAVEGACION, RUTAS, type ClaveNavegacion } from '@/config/rutas';
import { busquedaRecordada } from '@/hooks/useFiltros';
import estilos from './Navegacion.module.css';

const ICONOS: Record<ClaveNavegacion, LucideIcon> = {
  beneficios: LayoutGrid,
  comparar: Columns3,
  resumen: PieChart,
};

interface Props {
  variante: 'superior' | 'inferior';
}

export function Navegacion({ variante }: Props) {
  // Se vuelve a leer en cada cambio de ruta para usar la última búsqueda del listado.
  useLocation();

  return (
    <ul className={estilos[variante]}>
      {NAVEGACION.map(({ clave, ruta, etiqueta }) => {
        const Icono = ICONOS[clave];
        // Volver a "Beneficios" conserva los filtros que el usuario tenía.
        const destino = ruta === RUTAS.beneficios ? { pathname: ruta, search: busquedaRecordada() } : ruta;
        return (
          <li key={clave}>
            <NavLink
              to={destino}
              viewTransition
              end
              className={({ isActive }) => `${estilos.enlace} ${isActive ? estilos.activo : ''}`}
            >
              <Icono size={variante === 'inferior' ? 20 : 16} aria-hidden />
              <span>{etiqueta}</span>
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
}
