import { Table, TableBody, TableHead } from "@/components/ui/table"
import { cn } from "@/lib/utils"

type FiguresProps = {
  heads: string[]
  /** What sums them up, above them. */
  totals?: Row[]
  rows: Row[]
}

type Row = { name: string; cells: string[] }

/** What a chart draws, in the place of its drawing. */
export function Figures({ heads, totals = [], rows }: FiguresProps) {
  return (
    <div className="mt-auto h-[calc(var(--plot)+32px)] overflow-auto">
      <Table className="text-sm">
        <thead>
          <tr>
            {heads.map((name, index) => (
              <TableHead
                key={index}
                className={cn(
                  "sticky top-0 z-1 bg-card align-bottom leading-[1.35]",
                  index > 0 && numberClassName
                )}
              >
                {name}
              </TableHead>
            ))}
          </tr>
        </thead>
        <TableBody className="[&_td,&_th]:h-9.5">
          {[...totals, ...rows].map(({ name, cells }, index) => (
            <tr
              key={name}
              className={cn(index < totals.length && "*:font-semibold!")}
            >
              <th
                scope="row"
                className="py-2 pr-2.5 leading-[1.4] whitespace-nowrap"
              >
                {name}
              </th>
              {cells.map((text, index) => (
                <td key={index} className={numberClassName}>
                  {text}
                </td>
              ))}
            </tr>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

const numberClassName = "pl-3.5 text-right"
