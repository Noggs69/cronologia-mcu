import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/** Resume las infracciones para que el fallo del test sea legible. */
function summarize(violations: Awaited<ReturnType<AxeBuilder['analyze']>>['violations']): string[] {
  return violations.map(
    (violation) =>
      `${violation.id} (${String(violation.nodes.length)}): ${violation.nodes
        .slice(0, 3)
        .map((node) => node.target.join(' '))
        .join(' | ')}`,
  );
}

test.describe('accesibilidad', () => {
  // Sin animaciones, axe evalúa el contraste sobre el estado final de cada elemento.
  test.use({ reducedMotion: 'reduce' });

  test('la línea temporal no tiene infracciones WCAG AA detectables', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('article')).toHaveCount(63);
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(summarize(results.violations)).toEqual([]);
  });

  test('la ficha de un título no tiene infracciones WCAG AA detectables', async ({ page }) => {
    await page.goto('/titulo/captain-america-civil-war');
    await page
      .getByRole('button', { name: 'Marcar como visto: Capitán América: Civil War', exact: true })
      .click();
    await expect(page.getByRole('heading', { name: 'Qué ocurre' })).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(summarize(results.violations)).toEqual([]);
  });

  test('el mapa de conexiones no tiene infracciones WCAG AA detectables', async ({ page }) => {
    await page.goto('/conexiones');
    await expect(page.locator('.react-flow__node[data-id="iron-man"]')).toBeVisible();
    await page.locator('.react-flow__node[data-id="iron-man"]').click();
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(summarize(results.violations)).toEqual([]);
  });

  test('el primer tabulador lleva al enlace para saltar al contenido', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'La navegación con teclado se prueba en escritorio');
    await page.goto('/');
    await expect(page.getByRole('article')).toHaveCount(63);
    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: 'Saltar al contenido' });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#contenido$/);
  });

  test('el orden se puede cambiar solo con el teclado', async ({ page, isMobile }) => {
    test.skip(isMobile, 'La navegación con teclado se prueba en escritorio');
    await page.goto('/');
    await page.getByRole('radio', { name: /Orden cronológico/ }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: /Orden de estreno/ })).toBeChecked();
    await expect(page.locator('#fase-1')).toBeVisible();
  });

  test('respeta prefers-reduced-motion', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('article')).toHaveCount(63);
    const scrollBehavior = await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    );
    expect(scrollBehavior).toBe('auto');

    // Las tarjetas que aún no han entrado en pantalla no deben estar desplazadas.
    const transform = await page
      .getByRole('article')
      .last()
      .evaluate((card) => getComputedStyle(card.parentElement ?? card).transform);
    expect(transform).toBe('none');
  });

  test('cada página tiene un único encabezado de nivel 1', async ({ page }) => {
    for (const path of ['/', '/titulo/iron-man', '/conexiones']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    }
  });
});
