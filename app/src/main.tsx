/**
 * Punto de entrada: monta la app y carga los estilos globales.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/base.css';

const raiz = document.getElementById('raiz');
if (!raiz) throw new Error('No se encontró el elemento #raiz en index.html');

// Herramientas de mantenimiento solo en desarrollo (no entran en el sitio publicado).
if (import.meta.env.DEV) void import('./dev/mapearLugares');

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
