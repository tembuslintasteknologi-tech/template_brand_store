import type { ReactNode } from 'react';

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  align?: 'left' | 'right';
  /** Columns that only make sense in the wide table, such as a long id. */
  wideOnly?: boolean;
  /** Skip this column in the mobile card body (used for the primary cell). */
  mobileHidden?: boolean;
}

interface ResponsiveTableProps<T> {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  primary: (row: T) => ReactNode;
}

/**
 * A real table on wide screens and a stacked definition list on narrow ones. The mobile version is
 * not the table shrunk down: each row becomes a labelled block, so nothing overflows sideways.
 */
export function ResponsiveTable<T>({ caption, columns, rows, rowKey, primary }: ResponsiveTableProps<T>) {
  const wideColumns = columns.filter((column) => !column.mobileHidden);

  return (
    <>
      <div className="hidden md:block">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line text-left">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`pb-2 pr-4 text-xs font-semibold tracking-wide text-muted uppercase ${
                    column.align === 'right' ? 'text-right' : ''
                  }`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={rowKey(row)} className="align-top">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`py-3 pr-4 ${column.align === 'right' ? 'text-right tabular' : ''}`}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-line md:hidden">
        <span className="sr-only">{caption}</span>
        {rows.map((row) => (
          <li key={rowKey(row)} className="py-3">
            <div className="mb-2 font-medium text-ink">{primary(row)}</div>
            <dl className="grid grid-cols-1 gap-1.5 text-sm">
              {wideColumns.map((column) => (
                <div key={column.key} className="flex justify-between gap-4">
                  <dt className="text-muted">{column.header}</dt>
                  <dd className={`text-right text-ink ${column.align === 'right' ? 'tabular' : ''}`}>
                    {column.render(row)}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
