import { expect, test } from './fixtures';

test.describe('mapa de conexiones', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/conexiones');
    await expect(page.locator('.react-flow__node[data-id="iron-man"]')).toBeVisible();
  });

  test('dibuja el grafo y explica el título seleccionado', async ({ page }) => {
    const filters = page.getByRole('group', { name: 'Filtros del mapa' });
    await expect(filters.getByRole('status')).toHaveText('63 títulos · 105 conexiones');
    expect(await page.locator('.react-flow__edge').count()).toBeGreaterThan(5);

    await page.locator('.react-flow__node[data-id="iron-man"]').click();
    const details = page.locator('section', { has: page.locator('#detalle-titulo') });
    await expect(details.getByRole('heading', { level: 2 })).toContainText('Iron Man');
    await expect(details.getByRole('link', { name: 'Abrir la ficha completa' })).toHaveAttribute(
      'href',
      '/titulo/iron-man',
    );
    await expect(details.getByRole('link', { name: /Los Vengadores/ })).toBeVisible();

    await details.getByRole('button', { name: 'Quitar selección' }).click();
    await expect(details.getByRole('heading', { level: 2 })).toHaveText('Cómo usar el mapa');
  });

  test('filtra por personaje, fase y tipo de conexión', async ({ page }) => {
    const filters = page.getByRole('group', { name: 'Filtros del mapa' });
    const status = filters.getByRole('status');

    await filters.getByRole('combobox', { name: 'Personaje' }).selectOption('loki');
    await expect(status).not.toHaveText('63 títulos · 105 conexiones');
    await expect(page.locator('.react-flow__node[data-id="loki-t1"]')).toBeVisible();
    await expect(page.locator('.react-flow__node[data-id="black-panther"]')).toHaveCount(0);

    await filters.getByRole('button', { name: 'Quitar filtros' }).click();
    await expect(status).toHaveText('63 títulos · 105 conexiones');

    await filters.getByRole('button', { name: 'Fase 1' }).click();
    await expect(status).toContainText('6 títulos');
    await expect(page.locator('.react-flow__node-title')).toHaveCount(6);

    await filters.getByRole('button', { name: 'Escena poscréditos' }).click();
    await expect(filters.getByRole('button', { name: 'Escena poscréditos' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const edges = await page.locator('.react-flow__edge').count();
    expect(edges).toBeGreaterThan(0);
    expect(edges).toBeLessThan(12);
  });

  test('permite arrastrar un nodo', async ({ page, isMobile }) => {
    test.skip(isMobile, 'El arrastre con ratón solo se prueba en escritorio');
    const node = page.locator('.react-flow__node[data-id="iron-man"]');
    const before = await node.boundingBox();
    if (!before) throw new Error('El nodo no está en pantalla');

    await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
    await page.mouse.down();
    await page.mouse.move(before.x + before.width / 2 + 90, before.y + before.height / 2 + 60, {
      steps: 8,
    });
    await page.mouse.up();

    const after = await node.boundingBox();
    if (!after) throw new Error('El nodo ha desaparecido');
    expect(after.x - before.x).toBeGreaterThan(60);
    expect(after.y - before.y).toBeGreaterThan(30);
  });

  test('se puede seleccionar un título con el teclado', async ({ page, isMobile }) => {
    test.skip(isMobile, 'La navegación con teclado se prueba en escritorio');
    await page.locator('.react-flow__node[data-id="iron-man"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#detalle-titulo')).toContainText('Iron Man');
  });

  test('abre el mapa con el título de la ficha ya seleccionado', async ({ page }) => {
    await page.goto('/titulo/iron-man');
    await page.getByRole('link', { name: 'Ver el mapa' }).click();
    await expect(page).toHaveURL(/\/conexiones\?titulo=iron-man$/);
    await expect(page.locator('#detalle-titulo')).toContainText('Iron Man');
    await expect(
      page.locator('.react-flow__node[data-id="iron-man"] [data-selected="true"]'),
    ).toBeVisible();
    await expect(page.locator('.react-flow__node[data-id="the-avengers"]')).toBeVisible();
  });

  test('ofrece las mismas conexiones como lista de texto', async ({ page }) => {
    const summary = page.getByText('Ver las 105 conexiones como lista');
    await summary.click();
    const list = page.locator('details', { has: summary }).getByRole('listitem');
    await expect(list).toHaveCount(105);
    await expect(list.first()).toContainText('Iron Man');
    await expect(list.first()).toContainText('Escena poscréditos');
  });
});
