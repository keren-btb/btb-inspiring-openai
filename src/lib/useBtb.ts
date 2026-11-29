import { useEffect, useState } from 'react'
import { loadBtbData, type BtbData } from './btb'

// Live data from the BtB app. `data` is null until it arrives (and on the
// prerendered page Google first sees); `failed` is true if the database can't be reached.
export function useBtb() {
  const [data, setData] = useState<BtbData | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    loadBtbData()
      .then((d) => live && setData(d))
      .catch(() => live && setFailed(true))
    return () => { live = false }
  }, [])
  return { data, failed }
}
