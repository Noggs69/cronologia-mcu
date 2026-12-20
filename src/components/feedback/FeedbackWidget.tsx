import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { validateFeedback, type FeedbackErrors } from '../../logic/feedback';
import { FeedbackError, sendFeedback } from '../../services/feedbackClient';
import { Icon } from '../ui/Icon';
import styles from './FeedbackWidget.module.css';

const STARS = [1, 2, 3, 4, 5] as const;
const THANKS = '¡Gracias por tu comentario! 🦸';
const THANKS_MS = 1800;

/**
 * Botón flotante «¿Qué te parece?» y su ventana de opinión.
 * El envío va al endpoint configurado en `src/config/feedback.ts`; si falla,
 * el formulario conserva lo escrito.
 */
export function FeedbackWidget() {
  const titleId = useId();
  const commentId = useId();
  const contactId = useId();
  const ratingErrorId = useId();
  const commentErrorId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const commentRef = useRef<HTMLTextAreaElement>(null);

  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [contact, setContact] = useState('');
  const [errors, setErrors] = useState<FeedbackErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [thanks, setThanks] = useState(false);
  const [toast, setToast] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Cierra al pulsar el fondo oscurecido, fuera del recuadro.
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

  useEffect(() => {
    if (!thanks) return;
    const timer = window.setTimeout(() => {
      setOpen(false);
      setThanks(false);
      setToast(true);
    }, THANKS_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [thanks]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast(false);
    }, 4000);
    return () => {
      window.clearTimeout(timer);
    };
  }, [toast]);

  function resetForm(): void {
    setRating(null);
    setComment('');
    setContact('');
    setErrors({});
    setSubmitError(null);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (sending || thanks) return;

    const draft = { rating, comment, contact };
    const nextErrors = validateFeedback(draft);
    setErrors(nextErrors);
    setSubmitError(null);
    if (nextErrors.rating !== undefined || nextErrors.comment !== undefined) {
      if (nextErrors.comment !== undefined) commentRef.current?.focus();
      return;
    }

    setSending(true);
    try {
      await sendFeedback(draft);
      resetForm();
      setThanks(true);
    } catch (error) {
      const message =
        error instanceof FeedbackError
          ? error.message
          : 'No se ha podido enviar el comentario. Inténtalo de nuevo en un momento.';
      setSubmitError(message);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={styles.launcher}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setToast(false);
          setOpen(true);
        }}
      >
        💬 ¿Qué te parece?
      </button>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby={titleId}
        onClose={() => {
          setOpen(false);
        }}
      >
        <div className={styles.panel}>
          <div className={styles.bar}>
            <h2 id={titleId} className={styles.title}>
              ¿Qué te parece?
            </h2>
            <button
              type="button"
              className={styles.close}
              aria-label="Cerrar"
              onClick={() => {
                setOpen(false);
              }}
            >
              <Icon name="close" />
            </button>
          </div>

          {thanks ? (
            <p className={styles.thanks} role="status">
              {THANKS}
            </p>
          ) : (
            <form className={styles.form} onSubmit={(event) => void onSubmit(event)} noValidate>
              <fieldset
                className={styles.stars}
                aria-describedby={errors.rating ? ratingErrorId : undefined}
                aria-invalid={errors.rating ? true : undefined}
              >
                <legend>Valoración</legend>
                <div className={styles.starRow}>
                  {STARS.map((value) => (
                    <label
                      key={value}
                      className={[
                        styles.star,
                        rating !== null && value <= rating ? styles.starOn : '',
                      ].join(' ')}
                    >
                      <input
                        type="radio"
                        name="valoracion"
                        value={value}
                        checked={rating === value}
                        onChange={() => {
                          setRating(value);
                          setErrors((current) => {
                            const next = { ...current };
                            delete next.rating;
                            return next;
                          });
                        }}
                      />
                      <span aria-hidden="true">★</span>
                      <span className="visually-hidden">
                        {value === 1 ? '1 estrella' : `${String(value)} estrellas`}
                      </span>
                    </label>
                  ))}
                </div>
                {errors.rating ? (
                  <p id={ratingErrorId} className={styles.fieldError}>
                    {errors.rating}
                  </p>
                ) : null}
              </fieldset>

              <div className={styles.field}>
                <label htmlFor={commentId}>¿Qué mejorarías o qué te ha gustado?</label>
                <textarea
                  ref={commentRef}
                  id={commentId}
                  name="comment"
                  rows={4}
                  maxLength={2000}
                  required
                  value={comment}
                  aria-invalid={errors.comment ? true : undefined}
                  aria-describedby={errors.comment ? commentErrorId : undefined}
                  onChange={(event) => {
                    setComment(event.target.value);
                    if (errors.comment) {
                      setErrors((current) => {
                        const next = { ...current };
                        delete next.comment;
                        return next;
                      });
                    }
                  }}
                />
                {errors.comment ? (
                  <p id={commentErrorId} className={styles.fieldError}>
                    {errors.comment}
                  </p>
                ) : null}
              </div>

              <div className={styles.field}>
                <label htmlFor={contactId}>
                  Nombre o Instagram <span className={styles.optional}>(opcional)</span>
                </label>
                <input
                  id={contactId}
                  name="name"
                  type="text"
                  maxLength={80}
                  autoComplete="nickname"
                  value={contact}
                  onChange={(event) => {
                    setContact(event.target.value);
                  }}
                />
              </div>

              {submitError ? (
                <p className={styles.submitError} role="alert">
                  {submitError}
                </p>
              ) : null}

              <button type="submit" className={styles.submit} disabled={sending}>
                {sending ? 'Enviando…' : 'Enviar comentario'}
              </button>
            </form>
          )}
        </div>
      </dialog>

      {toast ? (
        <p className={styles.toast} role="status">
          {THANKS}
        </p>
      ) : null}
    </>
  );
}
