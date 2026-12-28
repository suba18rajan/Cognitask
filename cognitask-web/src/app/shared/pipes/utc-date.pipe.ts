import { Pipe, PipeTransform } from '@angular/core';

/**
 * The API stores UTC, but values read back from SQL Server are serialised without "Z".
 * Without this, the browser would treat them as local time.
 */
@Pipe({ name: 'utcDate' })
export class UtcDatePipe implements PipeTransform {
  transform(value: string): Date {
    const hasZone = /(Z|[+-]\d{2}:\d{2})$/i.test(value);
    return new Date(hasZone ? value : `${value}Z`);
  }
}
