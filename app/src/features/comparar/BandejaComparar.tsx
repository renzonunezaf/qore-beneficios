/**
 * Bandeja flotante con los beneficios elegidos para comparar.
 * Aparece en el listado cuando hay al menos uno elegido.
 */
import { ArrowRight, X } from 'lucide-react';
import { Link } from 'react-router';
import { UMBRALES } from '@/config/app';
import { TEXTOS_COMPARAR as T } from '@/config/calculadora';
import { RUTAS } from '@/config/rutas';
import { ImagenComercio } from '@/components/ImagenComercio/ImagenComercio';
import { useComparar } from '@/hooks/useComparar';
import { BENEFICIOS_POR_ID } from '@/lib/datos';
import estilos from './BandejaComparar.module.css';

export function BandejaComparar() {
  const { ids, quitar, vaciar, listo } = useComparar();
  const elegidos = ids.map((id) => BENEFICIOS_POR_ID.get(id)).filter((b) => b !== undefined);
  if (!elegidos.length) return null;

  return (
    <aside className={estilos.bandeja} aria-label={T.titulo}>
      <ul className={estilos.elegidos}>
        {elegidos.map((b) => (
          <li key={b.id} title={b.comercio}>
            <ImagenComercio url={b.urlImagen} nombre={b.comercio} variante="miniatura" />
            <button type="button" className={estilos.quitar} onClick={() => quitar(b.id)} aria-label={`${T.quitar}: ${b.comercio}`}>
              <X size={11} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <p className={estilos.texto}>{T.seleccionados(elegidos.length, UMBRALES.maxComparar)}</p>
      <button type="button" className={estilos.vaciar} onClick={vaciar}>
        {T.limpiar}
      </button>
      {listo ? (
        <Link to={RUTAS.comparar} className={estilos.ir} viewTransition>
          {T.irAComparar} <span className="num">({elegidos.length})</span>
          <ArrowRight size={15} aria-hidden />
        </Link>
      ) : (
        <span className={estilos.ir} aria-disabled title={T.minimo(UMBRALES.minComparar)}>
          {T.irAComparar}
        </span>
      )}
    </aside>
  );
}
