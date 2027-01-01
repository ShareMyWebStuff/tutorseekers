import type { ReactNode } from "react";

/** A table that becomes a list of labelled lines on a phone. */
export function ProfileTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: { key: string | number; cells: ReactNode[] }[];
}) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <table className="w-full text-sm text-brand-slate max-md:block">
        <thead className="bg-[#eef4fa] text-left text-brand-ink max-md:sr-only">
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className="px-4 py-3 font-semibold">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y max-md:block">
          {rows.map(({ key, cells }) => (
            <tr key={key} className="max-md:block max-md:px-4 max-md:py-3">
              {cells.map((cell, index) => (
                <td
                  key={columns[index]}
                  className="wrap-anywhere first:font-semibold first:text-brand-ink max-md:flex max-md:justify-between max-md:gap-4 max-md:py-1.5 max-md:text-right md:px-4 md:py-3"
                >
                  <span
                    aria-hidden="true"
                    className="shrink-0 text-left font-medium text-brand-slate md:hidden"
                  >
                    {columns[index]}
                  </span>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
