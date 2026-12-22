import { expect, test } from './fixtures';

test.describe('línea temporal', () => {
  test('muestra las etapas de la historia con todos los títulos', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Cronología');
    await expect(page.getByRole('radio', { name: /Orden cronológico/ })).toBeChecked();
    await expect(page.locator('section[id^="etapa-"]')).not.toHaveCount(0);
    await expect(page.getByRole('article')).toHaveCount(63);
    await expect(page.getByRole('search').getByRole('status')).toHaveText('63 títulos');
    await expect(
      page.getByRole('navigation', { name: 'Etapas de la historia' }).getByRole('link'),
    ).not.toHaveCount(0);
  });

  test('alterna entre orden de estreno y orden cronológico y lo recuerda', async ({ page }) => {
    await page.goto('/');
    const firstCard = page.getByRole('article').first().getByRole('heading');
    await expect(firstCard).toHaveText('Ojos de Wakanda');

    await page.getByRole('radio', { name: /Orden de estreno/ }).check();
    await expect(firstCard).toHaveText('Iron Man');
    await expect(page.locator('section[id^="fase-"]')).toHaveCount(6);
    await expect(page.locator('section[id^="etapa-"]')).toHaveCount(0);
    await expect(page.getByRole('article')).toHaveCount(63);

    await page.reload();
    await expect(page.getByRole('radio', { name: /Orden de estreno/ })).toBeChecked();
    await expect(firstCard).toHaveText('Iron Man');
  });

  test('busca por texto e informa cuando no hay resultados', async ({ page }) => {
    await page.goto('/');
    const search = page.getByRole('searchbox', { name: /Buscar/ });

    await search.fill('ragnarok');
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Thor: Ragnarok' })).toBeVisible();
    await expect(page.getByRole('search').getByRole('status')).toHaveText('1 de 63 títulos');

    await search.fill('zzzz');
    await expect(page.getByRole('article')).toHaveCount(0);
    await expect(page.getByText('Ningún título coincide con esos filtros')).toBeVisible();

    await page.getByRole('status').getByRole('button', { name: 'Quitar filtros' }).click();
    await expect(page.getByRole('article')).toHaveCount(63);
    await expect(search).toHaveValue('');
  });

  test('filtra por fase, tipo, personaje y año', async ({ page }) => {
    await page.goto('/');
    const filters = page.getByRole('search');
    const cards = page.getByRole('article');

    await page.getByRole('radio', { name: /Orden de estreno/ }).check();
    await filters.getByRole('button', { name: 'Fase 4' }).click();
    await filters.getByRole('button', { name: 'Series' }).click();
    await expect(filters.getByRole('button', { name: 'Fase 4' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator('section[id^="fase-"]')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Bruja Escarlata y Visión' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Iron Man', exact: true })).toHaveCount(0);
    const phaseFourSeries = await cards.count();
    expect(phaseFourSeries).toBeGreaterThan(3);
    expect(phaseFourSeries).toBeLessThan(15);

    await filters.getByRole('button', { name: 'Quitar filtros' }).click();
    await expect(cards).toHaveCount(63);

    await filters.getByRole('combobox', { name: 'Personaje' }).selectOption('scott-lang');
    await expect(page.getByRole('link', { name: 'Ant-Man', exact: true })).toBeVisible();
    const scottLang = await cards.count();
    expect(scottLang).toBeGreaterThan(3);
    expect(scottLang).toBeLessThan(10);

    await filters.getByRole('combobox', { name: 'Año de estreno' }).selectOption('2015');
    await expect(cards).toHaveCount(1);
    await expect(cards.getByRole('heading')).toHaveText('Ant-Man');
  });

  test('marca un título como visto y conserva el progreso al recargar', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Marcar como visto: Iron Man', exact: true }).click();

    const watched = page.getByRole('button', { name: 'Visto: Iron Man', exact: true });
    await expect(watched).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('progressbar', { name: 'Progreso total' })).toHaveAttribute(
      'aria-valuetext',
      '1 de 63 títulos vistos',
    );
    await expect(page.getByText('Siguiente por ver')).toBeVisible();
    await expect(page.locator('a', { hasText: 'Siguiente por ver' })).toContainText(
      'Ojos de Wakanda',
    );

    await page.reload();
    await expect(watched).toHaveAttribute('aria-pressed', 'true');

    page.once('dialog', (dialog) => void dialog.accept());
    await page.getByRole('button', { name: 'Borrar progreso' }).click();
    await expect(
      page.getByRole('button', { name: 'Marcar como visto: Iron Man', exact: true }),
    ).toBeVisible();
  });

  test('«Sorpréndeme» abre la ficha de un título sin ver', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Sorpréndeme' }).click();
    await expect(page).toHaveURL(/\/titulo\/[a-z0-9-]+$/);
    await expect(page.getByRole('button', { name: /^Marcar como visto: .+$/ })).toBeVisible();
  });

  test('el modo sin spoilers oculta la explicación de lo que no se ha visto', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('switch', { name: /Modo sin spoilers/ })).toBeChecked();
    await expect(page.getByText('Thanos borra a media población')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'El Chasquido y el Lapso' })).toHaveCount(0);
    await expect(page.getByText('El Chasquido', { exact: true })).toHaveCount(0);

    await page.getByRole('link', { name: 'Iron Man', exact: true }).click();

    await expect(page).toHaveURL(/\/titulo\/iron-man$/);
    await expect(page.getByText('Modo sin spoilers: hemos ocultado la explicación')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Qué ocurre' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Mostrar la explicación de la trama' }).click();
    await expect(page.getByRole('heading', { name: 'Qué ocurre' })).toBeVisible();
  });

  test('sin clave de TMDB avisa y usa carátulas generadas, sin imágenes locales', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByText('Imágenes desactivadas')).toBeVisible();
    const sources = await page
      .locator('img')
      .evaluateAll((images) => images.map((image) => (image as HTMLImageElement).src));
    for (const source of sources) {
      expect(source).toMatch(/^https:\/\/(image\.tmdb\.org|www\.themoviedb\.org)\//);
    }
  });
});
