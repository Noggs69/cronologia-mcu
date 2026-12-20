import { expect, test as base } from '@playwright/test';

const PLACEHOLDER_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="16"><rect width="120" height="16" fill="#0d253f"/></svg>';

/**
 * Test base del proyecto:
 * - sustituye las peticiones a terceros (logotipo de TMDB y reproductor de YouTube)
 *   por respuestas locales, para que las pruebas no dependan de la red;
 * - falla si la página lanza errores de JavaScript o la consola registra errores
 *   (por ejemplo, un recurso bloqueado por la política de seguridad de contenido).
 */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(`console: ${message.text()}`);
      });

      await page.route('https://www.themoviedb.org/**', (route) =>
        route.fulfill({ contentType: 'image/svg+xml', body: PLACEHOLDER_SVG }),
      );
      await page.route('https://www.youtube-nocookie.com/**', (route) =>
        route.fulfill({ contentType: 'text/html', body: '<title>Reproductor simulado</title>' }),
      );
      // Las pruebas no deben enviar comentarios reales al Formspree del sitio.
      await page.route('https://formspree.io/**', (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: '{"ok":true}',
        }),
      );

      await use(errors);
      expect(errors, 'La página no debe registrar errores').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
