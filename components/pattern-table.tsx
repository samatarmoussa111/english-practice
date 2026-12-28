import { Fragment } from "react"

import { forms, type Structure } from "@/lib/grammar"

// Tableau récap : un vrai tableau sur grand écran, une carte par pattern sur mobile
export function PatternTable({ structures }: { structures: Structure[] }) {
  const patterns = structures.flatMap((s) => s.patterns)
  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th scope="col" className="p-3 font-medium">
                Pattern
              </th>
              {forms.map((f) => (
                <th key={f.key} scope="col" className="p-3 font-medium">
                  {f.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {patterns.map((p) => (
              <tr key={p.name} className="align-top">
                <th scope="row" className="p-3 font-medium">
                  {p.name}
                </th>
                {forms.map((f) => (
                  <td key={f.key} className="p-3 text-muted-foreground">
                    {p[f.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="flex flex-col divide-y rounded-xl border md:hidden">
        {patterns.map((p) => (
          <li key={p.name} className="flex flex-col gap-2 p-4">
            <p className="font-medium">{p.name}</p>
            <dl className="grid grid-cols-[1.75rem_1fr] gap-y-1 text-sm">
              {forms.map((f) => (
                <Fragment key={f.key}>
                  <dt className="font-medium" aria-label={f.label}>
                    {f.sign}
                  </dt>
                  <dd className="text-muted-foreground">{p[f.key]}</dd>
                </Fragment>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  )
}
