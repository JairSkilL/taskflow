import type { ReactNode } from 'react';
import Logo from './Logo';

const DEFAULT_TAGLINE = 'Organiza tus tareas, cumple tus fechas límite y mira tu avance en un solo lugar.';

/** Diseño compartido por las pantallas de acceso (login, registro y recuperar contraseña) */
export default function AuthLayout({ children, tagline = DEFAULT_TAGLINE }: { children: ReactNode; tagline?: string }) {
  return (
    <main className="auth-page">
      <section className="auth-main">
        <div className="auth-card">
          <Logo />
          <p className="auth-tagline">{tagline}</p>
          {children}
        </div>
      </section>

      <section className="auth-aside" aria-hidden>
        <p className="auth-quote">Lo que anotas, lo terminas.</p>
        <div className="auth-sample">
          <div className="sample-row is-done">
            <span className="sample-check">✓</span>
            <span>Entregar avance del proyecto</span>
            <span className="tag tag-category">
              <span className="dot cat-estudios" /> Estudios
            </span>
          </div>
          <div className="sample-row">
            <span className="sample-check" />
            <span>Preparar presentación del jueves</span>
            <span className="tag tag-category">
              <span className="dot cat-trabajo" /> Trabajo
            </span>
          </div>
          <div className="sample-row">
            <span className="sample-check" />
            <span>Pagar servicios de la casa</span>
            <span className="tag tag-category">
              <span className="dot cat-hogar" /> Hogar
            </span>
          </div>
        </div>
        <p className="auth-caption">Categorías, prioridades, fechas límite y un calendario para ver tu semana completa.</p>
      </section>
    </main>
  );
}
