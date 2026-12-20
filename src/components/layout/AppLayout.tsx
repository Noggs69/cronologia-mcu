import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { FeedbackWidget } from '../feedback/FeedbackWidget';
import { Icon } from '../ui/Icon';
import { Footer } from './Footer';
import styles from './AppLayout.module.css';

const navClass = ({ isActive }: { isActive: boolean }): string =>
  [styles.navLink, isActive ? styles.navLinkActive : ''].join(' ');

/**
 * Armazón común a todas las páginas: enlace para saltar al contenido, cabecera
 * con navegación, zona principal y pie con la atribución de TMDB.
 * Al cambiar de página lleva el foco al contenido para quien navega con teclado.
 */
export function AppLayout() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#contenido">
        Saltar al contenido
      </a>
      <header className={styles.header}>
        <div className={`container ${styles.headerInner}`}>
          <Link to="/" className={styles.brand}>
            <span className={styles.brandMark}>MCU</span>
            <span className={styles.brandText}>Cronología</span>
          </Link>
          <nav aria-label="Principal">
            <ul className={styles.nav}>
              <li>
                <NavLink to="/" end className={navClass}>
                  <Icon name="clock" size={16} className={styles.navIcon} />
                  <span>Línea temporal</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/conexiones" className={navClass}>
                  <Icon name="graph" size={16} className={styles.navIcon} />
                  <span>Conexiones</span>
                </NavLink>
              </li>
            </ul>
          </nav>
        </div>
      </header>
      <main id="contenido" ref={mainRef} tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
      <Footer />
      <FeedbackWidget />
      <ScrollRestoration />
    </div>
  );
}
