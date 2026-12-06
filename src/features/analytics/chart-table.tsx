export interface ChartTableProps {
  caption: string
  columns: string[]
  rows: (string | number)[][]
}

export function ChartTable({ caption, columns, rows }: ChartTableProps) {
  return (
    <details className="group mt-3 rounded-lg border border-border/70 bg-muted/20">
      <summary className="cursor-pointer rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors select-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        View as table
      </summary>
      <div className="overflow-x-auto border-t border-border/70 px-3 py-2">
        <table className="w-full min-w-[28rem] text-left text-xs">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-border/70">
              {columns.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="px-2 py-1.5 font-medium text-muted-foreground"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr
                key={`${caption}-${rowIndex}`}
                className="border-b border-border/50 last:border-0"
              >
                {row.map((cell, cellIndex) => {
                  if (cellIndex === 0) {
                    return (
                      <th
                        key={`${rowIndex}-${cellIndex}`}
                        scope="row"
                        className="px-2 py-1.5 font-medium"
                      >
                        {cell}
                      </th>
                    )
                  }

                  return (
                    <td
                      key={`${rowIndex}-${cellIndex}`}
                      className="px-2 py-1.5 text-muted-foreground"
                    >
                      {cell}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
