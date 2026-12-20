import { Link } from 'react-router';
import { StatusMessage } from '../components/ui/StatusMessage';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import styles from './NotFoundPage.module.css';

/** Página para rutas que no existen. */
export function NotFoundPage() {
  useDocumentTitle('Página no encontrada');
  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>Esta página no existe en ninguna línea temporal</h1>
      <StatusMessage tone="empty" title="Error 404">
        <p>
          La dirección no corresponde a ninguna página.{' '}
          <Link to="/">Volver a la línea temporal</Link>.
        </p>
      </StatusMessage>
    </div>
  );
}
