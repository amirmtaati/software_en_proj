import type { Treatment } from '@/api/types'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'

import { upper, lower } from '@/lib/teeth'

interface Props {
  treatments: Treatment[]
  selected: number | null
  onSelect: (tooth: number | null) => void
  onAdd: () => void
}

export function ToothChart({ treatments, selected, onSelect, onAdd }: Props) {
  const treated = new Set(treatments.map(t => t.tooth))
  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>نقشه دندان‌های دائمی</CardTitle>
        <Button size="sm" onClick={onAdd}>{selected ? 'ثبت درمان دندان ' + selected : 'ثبت درمان'}</Button>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-slate-500 mb-4">دندان‌های سبز سابقه درمان دارند. برای دیدن سوابق، شماره دندان را انتخاب کنید.</p>
        <div className="overflow-x-auto">
          <div className="min-w-[560px] max-w-3xl mx-auto">
            <div className="flex justify-between text-xs text-slate-500">
              <span>چپ بیمار</span><span>فک بالا</span><span>راست بیمار</span>
            </div>
            {[upper, lower].map(row => (
              <div key={row[0]} className="teeth" dir="ltr">
                {row.map(number => (
                  <button key={number} aria-label={'دندان ' + number} aria-pressed={selected === number}
                    className={treated.has(number) ? 'treated' : ''}
                    onClick={() => onSelect(number === selected ? null : number)}>
                    {number}
                  </button>
                ))}
              </div>
            ))}
            <p className="text-center text-xs text-slate-500">فک پایین</p>
          </div>
        </div>
        {selected && <Button variant="link" onClick={() => onSelect(null)}>نمایش همه سوابق</Button>}
      </CardContent>
    </Card>
  )
}
