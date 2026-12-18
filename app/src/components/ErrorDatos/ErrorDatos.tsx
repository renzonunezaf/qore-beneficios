/**
 * Pantalla de error cuando el dataset no tiene la forma esperada.
 * Se muestra en lugar de la app para no presentar datos incorrectos.
 */
import { TriangleAlert } from 'lucide-react';
import estilos from './ErrorDatos.module.css';

interface Props {
  errores: string[];
}

export function ErrorDatos({ errores }: Props) {
  return (
    <section className={estilos.caja} role="alert">
      <TriangleAlert size={28} aria-hidden className={estilos.icono} />
      <h1 className={estilos.titulo}>No se pudo leer el dataset</h1>
      <p className={estilos.texto}>
        El archivo de datos no tiene el formato que la app espera. Vuelve a generarlo con{' '}
        <code>npm run actualizar-datos</code> o revisa si cambió el esquema del procesador.
      </p>
      <ul className={estilos.lista}>
        {errores.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
    </section>
  );
}
