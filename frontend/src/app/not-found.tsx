import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="center-screen">
      <div className="empty-state">
        <p className="empty-kicker">Error 404</p>

        <h1>Página no encontrada</h1>
        <p>La página que buscas no existe o fue movida.</p>
        <Link href="/" className="btn btn-primary">
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
