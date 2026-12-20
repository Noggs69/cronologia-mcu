import { useEffect, useRef, useState } from 'react';
import { youtubeEmbedUrl } from '../../logic/media';
import { Icon } from '../ui/Icon';
import styles from './TrailerButton.module.css';

export interface TrailerButtonProps {
  /** Id del vídeo oficial en YouTube. */
  youtubeId: string;
  /** Nombre del título, para los textos accesibles. */
  titleName: string;
}

/**
 * Botón que abre el tráiler oficial en un diálogo modal.
 * El reproductor de YouTube (dominio sin cookies) no se carga hasta que se pulsa,
 * así que no hay peticiones a terceros sin una acción del usuario.
 */
export function TrailerButton({ youtubeId, titleName }: TrailerButtonProps) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Cierra al pulsar fuera del reproductor (sobre el fondo oscurecido).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClick = (event: MouseEvent): void => {
      if (event.target === dialog) setOpen(false);
    };
    dialog.addEventListener('click', onClick);
    return () => {
      dialog.removeEventListener('click', onClick);
    };
  }, []);

  return (
    <>
      <button
        type="button"
        className={styles.button}
        onClick={() => {
          setOpen(true);
        }}
      >
        <Icon name="play" size={20} />
        Ver tráiler
      </button>
      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-label={`Tráiler de ${titleName}`}
        onClose={() => {
          setOpen(false);
        }}
      >
        <div>
          <div className={styles.bar}>
            <p className={styles.caption}>Tráiler oficial · {titleName}</p>
            <button
              type="button"
              className={styles.close}
              aria-label="Cerrar el tráiler"
              onClick={() => {
                setOpen(false);
              }}
            >
              <Icon name="close" />
            </button>
          </div>
          <div className={styles.frame}>
            {open ? (
              <iframe
                className={styles.player}
                src={youtubeEmbedUrl(youtubeId)}
                title={`Tráiler de ${titleName}`}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : null}
          </div>
        </div>
      </dialog>
    </>
  );
}
