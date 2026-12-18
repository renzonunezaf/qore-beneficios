/**
 * Raíz de la app: encabezado, tema y contenido principal.
 * Si el dataset no pasa la validación se muestra el error en lugar de datos incorrectos.
 */
import { Encabezado } from '@/components/Encabezado/Encabezado';
import { ErrorDatos } from '@/components/ErrorDatos/ErrorDatos';
import { SelectorTema } from '@/components/SelectorTema/SelectorTema';
import { PanelEstadoDatos } from '@/features/estado-datos/PanelEstadoDatos';
import { useTema } from '@/hooks/useTema';
import { CARGA } from '@/lib/datos';
import estilos from './App.module.css';

export function App() {
  const { opcion, setOpcion } = useTema();

  return (
    <>
      <Encabezado acciones={<SelectorTema valor={opcion} alCambiar={setOpcion} />} />
      <main className={estilos.principal}>
        {CARGA.ok ? <PanelEstadoDatos dataset={CARGA.dataset} /> : <ErrorDatos errores={CARGA.errores} />}
      </main>
    </>
  );
}
