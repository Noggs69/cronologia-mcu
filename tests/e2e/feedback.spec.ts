import { expect, test } from './fixtures';

const LAUNCHER = '💬 ¿Qué te parece?';

test.describe('opinión', () => {
  test('abre el formulario, se cierra con la X, Escape y el fondo, y no toca el progreso', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('article')).toHaveCount(63);
    await page.getByRole('button', { name: 'Marcar como visto: Iron Man', exact: true }).click();
    await page.getByRole('radio', { name: /Orden cronológico/ }).check();

    const launcher = page.getByRole('button', { name: LAUNCHER });
    await launcher.click();
    const dialog = page.getByRole('dialog', { name: '¿Qué te parece?' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Enviar comentario' })).toBeVisible();

    await dialog.getByRole('button', { name: 'Cerrar' }).click();
    await expect(dialog).toBeHidden();

    await launcher.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    await launcher.click();
    await expect(dialog).toBeVisible();
    // Un clic en la esquina de la ventana cae en el fondo, fuera del recuadro.
    await page.mouse.click(8, 8);
    await expect(dialog).toBeHidden();

    await expect(page.getByRole('radio', { name: /Orden cronológico/ })).toBeChecked();
    await expect(page.getByRole('button', { name: 'Visto: Iron Man', exact: true })).toBeVisible();
    await page
      .getByRole('searchbox', { name: 'Buscar por título, intérprete o personaje' })
      .fill('thor');
    await expect(page.getByRole('search').getByRole('status')).not.toHaveText('63 títulos');
  });

  test('si el envío falla, avisa y conserva lo escrito', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: LAUNCHER }).click();
    const dialog = page.getByRole('dialog', { name: '¿Qué te parece?' });

    await dialog.getByRole('button', { name: 'Enviar comentario' }).click();
    await expect(dialog.getByText('Elige una valoración de 1 a 5 estrellas.')).toBeVisible();
    await expect(dialog.getByText('Escribe qué mejorarías o qué te ha gustado.')).toBeVisible();

    await dialog.getByRole('radio', { name: '4 estrellas' }).check();
    await dialog.getByLabel('¿Qué mejorarías o qué te ha gustado?').fill('Más fichas de 2026');
    await dialog.getByLabel('Nombre o Instagram (opcional)').fill('@visitante');
    await dialog.getByRole('button', { name: 'Enviar comentario' }).click();

    await expect(dialog.getByRole('alert')).toContainText('no se ha enviado');
    await expect(dialog.getByLabel('¿Qué mejorarías o qué te ha gustado?')).toHaveValue(
      'Más fichas de 2026',
    );
    await expect(dialog.getByLabel('Nombre o Instagram (opcional)')).toHaveValue('@visitante');
    await expect(dialog.getByRole('radio', { name: '4 estrellas' })).toBeChecked();
    await expect(dialog).toBeVisible();
  });
});
