import { concatMap, from, map, Observable, of, toArray } from 'rxjs';
import { PagedResult } from '../models/paged-result.model';

export const MAX_PAGE_SIZE = 100;

/** Reads every page of a paginated endpoint, one request at a time. */
export function fetchAllPages<T>(
  loadPage: (pageNumber: number) => Observable<PagedResult<T>>,
): Observable<T[]> {
  return loadPage(1).pipe(
    concatMap((first) => {
      if (first.totalPages <= 1) {
        return of(first.items);
      }
      const remaining = Array.from({ length: first.totalPages - 1 }, (_, index) => index + 2);
      return from(remaining).pipe(
        concatMap((pageNumber) => loadPage(pageNumber)),
        toArray(),
        map((pages) => [...first.items, ...pages.flatMap((page) => page.items)]),
      );
    }),
  );
}
