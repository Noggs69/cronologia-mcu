import { expect, test } from './fixtures';

test.describe('ficha de un título', () => {
  test('muestra datos, explicación en tres partes, reparto y conexiones', async ({ page }) => {
    await page.goto('/titulo/avengers-endgame');
    await page
      .getByRole('button', { name: 'Marcar como visto: Vengadores: Endgame', exact: true })
      .click();
    await expect(page).toHaveTitle(/Vengadores: Endgame/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vengadores: Endgame');
    await expect(page.getByText('26 de abril de 2019')).toBeVisible();
    await expect(page.getByText('3 h 1 min')).toBeVisible();

    for (const heading of ['Qué ocurre', 'Su papel en la saga', 'Qué deja preparado']) {
      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    }
    await expect(page.getByText('Robert Downey Jr.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ver el mapa' })).toHaveAttribute(
      'href',
      '/conexiones?titulo=avengers-endgame',
    );

    const official = page.getByRole('link', { name: /Ficha oficial en Marvel\.com/ });
    await expect(official).toHaveAttribute('href', /^https:\/\/www\.marvel\.com\//);
    await expect(official).toHaveAttribute('rel', /noopener/);

    const connections = page.getByRole('complementary', { name: 'Conexiones' });
    await expect(connections.getByRole('link', { name: /Vengadores: Infinity War/ })).toBeVisible();
  });

  test('el tráiler solo se carga al pedirlo y usa youtube-nocookie', async ({ page }) => {
    await page.goto('/titulo/the-avengers');
    await expect(page.locator('iframe')).toHaveCount(0);

    await page.getByRole('button', { name: 'Ver tráiler' }).click();
    const dialog = page.getByRole('dialog', { name: 'Tráiler de Los Vengadores' });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('iframe')).toHaveAttribute(
      'src',
      /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}\?/,
    );

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.locator('iframe')).toHaveCount(0);
  });

  test('marca como visto desde la ficha', async ({ page }) => {
    await page.goto('/titulo/thor');
    await page.getByRole('button', { name: 'Marcar como visto: Thor', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Visto: Thor', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Visto: Thor', exact: true })).toBeVisible();
  });

  test('navega al título siguiente y vuelve a la línea temporal', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Iron Man', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Iron Man');

    await page.getByRole('link', { name: /Siguiente/ }).click();
    await expect(page).toHaveURL(/\/titulo\/iron-man-2$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Iron Man 2');

    await page.getByRole('link', { name: /Línea temporal/ }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('avisa cuando la explicación está pendiente', async ({ page }) => {
    await page.goto('/titulo/avengers-doomsday');
    await expect(page.getByText('Explicación en preparación')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Qué ocurre' })).toHaveCount(0);
  });

  test('informa si el título no existe', async ({ page }) => {
    await page.goto('/titulo/no-existe');
    await expect(page.getByText('No encontramos ese título')).toBeVisible();
    await page.getByRole('link', { name: 'Volver a la línea temporal' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('las rutas desconocidas muestran la página 404', async ({ page }) => {
    await page.goto('/una/ruta/rara');
    await expect(page.getByText('Error 404')).toBeVisible();
  });
});
