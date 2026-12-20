import { useMemo } from 'react';
import type { OrderMode } from '../logic/sorting';
import { buildTitleDetail, type TitleDetail } from '../logic/titleDetail';
import type { Catalog } from './useCatalog';

/**
 * Datos de la ficha de un título.
 * @returns `null` si el catálogo aún no ha cargado o el título no existe.
 */
export function useTitleDetail(
  catalog: Catalog | null,
  titleId: string | undefined,
  orderMode: OrderMode,
): TitleDetail | null {
  return useMemo(
    () =>
      catalog && titleId !== undefined
        ? buildTitleDetail(catalog.dataset, titleId, orderMode)
        : null,
    [catalog, titleId, orderMode],
  );
}
