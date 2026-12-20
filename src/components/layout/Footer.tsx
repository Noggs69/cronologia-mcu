import { useState } from 'react';
import styles from './Footer.module.css';

/** Logotipo oficial de TMDB, servido desde su propia web (no se guarda en el repositorio). */
const TMDB_LOGO_URL =
  'https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg';

/**
 * Pie de página con la atribución obligatoria de TMDB y los avisos legales del proyecto.
 * Si el logotipo no carga, se muestra el nombre en texto.
 */
export function Footer() {
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.attribution}>
          <a
            className={styles.logoLink}
            href="https://www.themoviedb.org/"
            target="_blank"
            rel="noreferrer noopener"
            aria-label="The Movie Database (se abre en una pestaña nueva)"
          >
            {logoFailed ? (
              <span className={styles.wordmark}>TMDB</span>
            ) : (
              <img
                src={TMDB_LOGO_URL}
                alt=""
                width={120}
                height={16}
                loading="lazy"
                onError={() => {
                  setLogoFailed(true);
                }}
              />
            )}
          </a>
          <p>
            Las imágenes de pósters, fondos y reparto proceden de TMDB. Este producto usa la API de
            TMDB, pero no está avalado ni certificado por TMDB.
          </p>
        </div>
        <p>
          Los tráilers se reproducen desde los canales oficiales de YouTube en modo de privacidad
          mejorada. Las sinopsis, explicaciones y conexiones son textos originales de este proyecto.
        </p>
        <p className={styles.legal}>
          Proyecto de aficionados sin ánimo de lucro, sin relación con Marvel Studios ni con The
          Walt Disney Company. Los nombres y personajes pertenecen a sus respectivos dueños.
        </p>
      </div>
    </footer>
  );
}
