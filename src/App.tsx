import { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { AppLayout } from './components/layout/AppLayout';
import { Skeleton } from './components/ui/Skeleton';
import { NotFoundPage } from './pages/NotFoundPage';
import { TimelinePage } from './pages/TimelinePage';
import { TitlePage } from './pages/TitlePage';

// El mapa arrastra React Flow, así que solo se descarga al entrar en su página.
const ConnectionsPage = lazy(() => import('./pages/ConnectionsPage'));

function ConnectionsRoute() {
  return (
    <Suspense
      fallback={
        <div
          className="container"
          style={{ paddingBlock: 'var(--space-6)' }}
          role="status"
          aria-label="Cargando el mapa de conexiones"
        >
          <Skeleton height="70dvh" radius="var(--radius-lg)" />
        </div>
      }
    >
      <ConnectionsPage />
    </Suspense>
  );
}

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <TimelinePage /> },
      { path: '/titulo/:id', element: <TitlePage /> },
      { path: '/conexiones', element: <ConnectionsRoute /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

/** Raíz de la aplicación: define las rutas y las monta dentro del armazón común. */
export function App() {
  return <RouterProvider router={router} />;
}
