/**
 * Raíz de la app: rutas. Si el dataset no pasa la validación se muestra el error
 * en lugar de datos incorrectos.
 */
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { ErrorDatos } from '@/components/ErrorDatos/ErrorDatos';
import { Layout } from '@/components/Layout/Layout';
import { RUTA_DETALLE, RUTAS } from '@/config/rutas';
import { PaginaComparar } from '@/features/comparar/PaginaComparar';
import { PaginaDetalle } from '@/features/detalle/PaginaDetalle';
import { PaginaResumen } from '@/features/resumen/PaginaResumen';
import { PaginaBeneficios } from '@/features/listado/PaginaBeneficios';
import { useTema } from '@/hooks/useTema';
import { CARGA } from '@/lib/datos';
import estilos from './App.module.css';

const enrutador = CARGA.ok
  ? createBrowserRouter([
      {
        element: <Layout />,
        children: [
          { path: RUTAS.beneficios, element: (
              <PaginaBeneficios
                beneficios={CARGA.dataset.beneficios}
                nivelesCompletos={CARGA.dataset.meta.filtros.niveles}
              />
            ),
          },
          { path: RUTA_DETALLE, element: <PaginaDetalle /> },
          { path: RUTAS.comparar, element: <PaginaComparar /> },
          { path: RUTAS.resumen, element: <PaginaResumen dataset={CARGA.dataset} /> },
          { path: '*', element: <Navigate to={RUTAS.beneficios} replace /> },
        ],
      },
    ], {
      // En GitHub Pages la app vive bajo /<repositorio>/ (vite.config.ts → base).
      basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/',
    })
  : null;

export function App() {
  // Aplica el tema también en la pantalla de error.
  useTema();
  if (!CARGA.ok || !enrutador) {
    return (
      <main className={estilos.principal}>
        <ErrorDatos errores={CARGA.ok ? [] : CARGA.errores} />
      </main>
    );
  }
  return <RouterProvider router={enrutador} />;
}
