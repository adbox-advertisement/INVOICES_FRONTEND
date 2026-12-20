import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { OmensaLogo } from "@/components/brand/OmensaLogo"
import type { CompanySettings } from "@/features/settings"
import { formatDate } from "@/lib/dates"
import { amountInWords, formatCedis, formatQuantity } from "@/lib/money"
import { cn } from "@/lib/utils"
import type { InvoiceStatus, InvoiceType } from "../types"
import "./invoice-document.css"

/** Everything the printed document shows besides the letterhead (settings). Money in pesewas. */
export interface DocumentData {
  type: InvoiceType
  numberFormatted: string
  issueDate: string
  validUntil: string | null
  status: InvoiceStatus
  billTo: { name: string; phone: string | null; address: string | null }
  items: Array<{ description: string; quantity: number; unitPricePesewas: number; amountPesewas: number }>
  subtotalPesewas: number
  discountPesewas: number
  taxLabel: string
  taxRate: number
  taxPesewas: number
  totalPesewas: number
  notes: string | null
  preparedBy: { name: string | null; signature: string | null } | null
  authorisedBy: { name: string | null; signature: string | null } | null
}

interface PageLayout {
  first: boolean
  rows: number[]
  table: boolean
  sum: boolean
  tail: boolean
}

const singlePage = (rowCount: number): PageLayout[] => [
  { first: true, rows: Array.from({ length: rowCount }, (_, i) => i), table: true, sum: true, tail: true },
]

/**
 * The A4 document. Items flow over as many sheets as they need, with the totals after them and
 * payment details and signatures at the foot of the last sheet, as Omensa-Invoice.html laid them
 * out. The preview scales to fit its column; `printable` also renders a full-size copy that is the
 * only thing a print shows.
 */
export function InvoiceDocument({ doc, settings, printable = false, className }: { doc: DocumentData; settings: CompanySettings; printable?: boolean; className?: string }) {
  const measureRef = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<PageLayout[]>(() => singlePage(doc.items.length))
  const fontsVersion = useFontsVersion()

  // Measure the blocks once at A4 width, then fill sheets by height. Row heights don't depend on
  // the page they land on, so this matches what the browser prints.
  useLayoutEffect(() => {
    const root = measureRef.current
    if (!root) return
    const next = paginate(root, doc.items.length)
    setLayout((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next))
  }, [doc, settings, fontsVersion])

  const sheets = layout.map((page, index) => (
    <Sheet key={index} doc={doc} settings={settings} page={page} pageNumber={index + 1} pageCount={layout.length} />
  ))

  return (
    <>
      <div ref={measureRef} className="omx-doc measure" aria-hidden="true">
        <MeasureSheet doc={doc} settings={settings} />
      </div>
      <ScaledPages className={className}>
        <div className="omx-doc on-screen">{sheets}</div>
      </ScaledPages>
      {printable ? <PrintCopy>{sheets}</PrintCopy> : null}
    </>
  )
}

function paginate(root: HTMLElement, rowCount: number): PageLayout[] {
  const q = (name: string) => root.querySelector<HTMLElement>(`[data-m="${name}"]`)
  const body = q("body")
  const mmProbe = q("mm")
  if (!body || !mmProbe) return singlePage(rowCount)
  const mm = mmProbe.getBoundingClientRect().height / 100
  const style = getComputedStyle(body)
  const available = body.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) + 1
  const height = (name: string) => q(name)?.getBoundingClientRect().height ?? 0

  const firstHeader = height("first")
  const contHeader = height("cont")
  const tableHead = height("thead")
  const rows = [...root.querySelectorAll<HTMLElement>('[data-m="row"]')].map((row) => row.getBoundingClientRect().height)
  // Measured inside flow-root wrappers, so these include the blocks' own top margin and padding.
  const sum = height("sum")
  const tail = height("tail")

  const pages: PageLayout[] = []
  let page: PageLayout = { first: true, rows: [], table: true, sum: false, tail: false }
  let used = firstHeader + 6 * mm + tableHead + (rowCount ? 0 : height("none"))
  const newPage = (table: boolean) => {
    pages.push(page)
    page = { first: false, rows: [], table, sum: false, tail: false }
    used = contHeader + (table ? 5 * mm + tableHead : 0)
  }

  rows.forEach((rowHeight, index) => {
    if (page.rows.length && used + rowHeight > available) newPage(true)
    page.rows.push(index)
    used += rowHeight
  })
  if (used + sum > available) newPage(false)
  page.sum = true
  used += sum
  if (used + tail > available) newPage(false)
  page.tail = true
  pages.push(page)
  return pages
}

// Re-measure once web fonts arrive: Montserrat is wider than the fallback.
function useFontsVersion() {
  const [version, setVersion] = useState(0)
  useEffect(() => {
    if (!document.fonts) return
    let alive = true
    const bump = () => alive && setVersion((v) => v + 1)
    void document.fonts.ready.then(bump)
    document.fonts.addEventListener?.("loadingdone", bump)
    return () => {
      alive = false
      document.fonts.removeEventListener?.("loadingdone", bump)
    }
  }, [])
  return version
}

/** Shrinks the 210mm-wide sheets to the width available, keeping the layout exactly as printed. */
function ScaledPages({ children, className }: { children: ReactNode; className?: string }) {
  const outerRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ scale: 1, width: 0, height: 0 })

  useLayoutEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) return
    const fit = () => {
      const width = inner.offsetWidth
      if (!width || !outer.clientWidth) return
      const scale = Math.min(1, outer.clientWidth / width)
      setBox({ scale, width: width * scale, height: inner.offsetHeight * scale })
    }
    // Observing reports the first size straight away, before the browser paints.
    const observer = new ResizeObserver(fit)
    observer.observe(outer)
    observer.observe(inner)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={outerRef} className={cn("w-full min-w-0", className)}>
      <div className="relative mx-auto" style={{ width: box.width || undefined, height: box.height || undefined }}>
        <div ref={innerRef} className="absolute left-0 top-0 w-[210mm] origin-top-left" style={{ transform: `scale(${box.scale})` }}>
          {children}
        </div>
      </div>
    </div>
  )
}

function PrintCopy({ children }: { children: ReactNode }) {
  const [host] = useState(() => Object.assign(document.createElement("div"), { id: "print-root" }))
  useEffect(() => {
    document.body.appendChild(host)
    return () => host.remove()
  }, [host])
  return createPortal(<div className="omx-doc">{children}</div>, host)
}

/* ---------------------------------------------------------------- the sheet */

function Sheet({ doc, settings, page, pageNumber, pageCount }: { doc: DocumentData; settings: CompanySettings; page: PageLayout; pageNumber: number; pageCount: number }) {
  return (
    <div className="sheet">
      <div className="sh-top" />
      <div className="sh-body">
        {page.first ? <FirstHeader doc={doc} settings={settings} /> : <ContHeader doc={doc} />}
        {page.table ? (
          <ItemsTable>
            {page.first && !doc.items.length ? <NoItemsRow /> : page.rows.map((index) => <ItemRow key={index} doc={doc} index={index} />)}
          </ItemsTable>
        ) : null}
        {page.sum ? <SumBlock doc={doc} /> : null}
        {page.tail ? <TailBlock doc={doc} settings={settings} /> : null}
      </div>
      <div className="sh-foot">
        <span>{settings.footerMessage}</span>
        <span className="pg">
          Page {pageNumber} of {pageCount}
        </span>
      </div>
    </div>
  )
}

/** One sheet holding every block, tagged for measuring. */
function MeasureSheet({ doc, settings }: { doc: DocumentData; settings: CompanySettings }) {
  return (
    <>
      <div data-m="mm" style={{ height: "100mm", width: 1 }} />
      <div className="sheet">
        <div className="sh-top" />
        <div className="sh-body" data-m="body" />
        <div className="sh-foot" />
      </div>
      <div className="sheet" style={{ height: "auto" }}>
        <div className="sh-body" style={{ overflow: "visible" }}>
          <div data-m="first" className="first">
            <FirstHeader doc={doc} settings={settings} />
          </div>
          <div data-m="cont" className="first">
            <ContHeader doc={doc} />
          </div>
          <ItemsTable headMarker>
            {doc.items.map((_, index) => <ItemRow key={index} doc={doc} index={index} marker />)}
            <NoItemsRow marker />
          </ItemsTable>
          <div data-m="sum" className="first">
            <SumBlock doc={doc} />
          </div>
          <div data-m="tail" className="first">
            <TailBlock doc={doc} settings={settings} />
          </div>
        </div>
      </div>
    </>
  )
}

function splitList(values: string[]) {
  return values.map((value) => value.trim()).filter(Boolean)
}

function FirstHeader({ doc, settings }: { doc: DocumentData; settings: CompanySettings }) {
  const lines = splitList(settings.productLines)
  const phones = splitList(settings.phones)
  const isProforma = doc.type === "PROFORMA"
  const amountLabel = doc.status === "PAID" ? "Amount paid" : "Amount due"
  return (
    <>
      <div className="hd">
        <div className="hd-brand">
          <OmensaLogo className="hd-logo" title={settings.name} />
          <div className="hd-tag">
            {settings.tagline ? <div className="co-tag">{settings.tagline}</div> : null}
            {lines.length ? (
              <div className="co-lines">
                {lines.map((line, i) => (
                  <span key={line}>
                    {i ? <i>|</i> : null}
                    {line}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>
        <div className="hd-title">
          {isProforma ? <div className="eyebrow">PRO FORMA</div> : null}
          <h1>INVOICE</h1>
          <div className="no">
            No.<b>{doc.numberFormatted || "—"}</b>
          </div>
        </div>
      </div>
      <div className="strip">
        <div>
          <span className="k">{settings.primaryAddressLabel || "Address"}</span>
          {settings.primaryAddress}
        </div>
        <div>
          <span className="k">{settings.secondaryAddressLabel || "Address"}</span>
          {settings.secondaryAddress}
          {settings.postalAddress ? (
            <>
              <br />
              {settings.postalAddress}
            </>
          ) : null}
        </div>
        <div>
          <span className="k">Call us</span>
          <div className="phones">
            {phones.map((phone) => (
              <span key={phone}>{phone}</span>
            ))}
          </div>
          {settings.email}
        </div>
      </div>
      <div className="parties">
        <div className="billto">
          <span className="k">Billed to</span>
          <div className="name">{doc.billTo.name || <span className="placeholder">Customer name</span>}</div>
          {doc.billTo.phone ? (
            <div className="line">
              <span className="lb">Tel</span>
              {doc.billTo.phone}
            </div>
          ) : null}
          {doc.billTo.address ? <div className="line">{doc.billTo.address}</div> : null}
        </div>
        <dl className="meta">
          <dt>{isProforma ? "Pro forma No." : "Invoice No."}</dt>
          <dd>{doc.numberFormatted || "—"}</dd>
          <dt>Date</dt>
          <dd>{formatDate(doc.issueDate)}</dd>
          {isProforma ? (
            <>
              <dt>Valid until</dt>
              <dd>{formatDate(doc.validUntil)}</dd>
            </>
          ) : null}
          <div className="due">
            <span>{amountLabel}</span>
            <b>GH₵ {formatCedis(doc.totalPesewas)}</b>
          </div>
        </dl>
        {doc.status === "PAID" ? <div className="stamp">PAID</div> : null}
        {doc.status === "VOID" ? <div className="stamp void">VOID</div> : null}
      </div>
    </>
  )
}

function ContHeader({ doc }: { doc: DocumentData }) {
  return (
    <div className="hd-cont">
      <OmensaLogo title="Omensa Limited" />
      <div className="r">
        {doc.type === "PROFORMA" ? "Pro Forma Invoice" : "Invoice"} No. {doc.numberFormatted}
        <b>continued</b>
      </div>
    </div>
  )
}

function ItemsTable({ children, headMarker = false }: { children: ReactNode; headMarker?: boolean }) {
  return (
    <table className="items">
      <colgroup>
        <col style={{ width: "10mm" }} />
        <col />
        <col style={{ width: "17mm" }} />
        <col style={{ width: "31mm" }} />
        <col style={{ width: "33mm" }} />
      </colgroup>
      <thead data-m={headMarker ? "thead" : undefined}>
        <tr>
          <th>#</th>
          <th>Item description</th>
          <th className="num">Qty</th>
          <th className="num">Unit price (GH₵)</th>
          <th className="num">Amount (GH₵)</th>
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  )
}

function ItemRow({ doc, index, marker = false }: { doc: DocumentData; index: number; marker?: boolean }) {
  const item = doc.items[index]
  return (
    <tr data-m={marker ? "row" : undefined}>
      <td className="idx">{index + 1}</td>
      <td>{item.description || " "}</td>
      <td className="num">{formatQuantity(item.quantity)}</td>
      <td className="num">{formatCedis(item.unitPricePesewas)}</td>
      <td className="num amt">{formatCedis(item.amountPesewas)}</td>
    </tr>
  )
}

function NoItemsRow({ marker = false }: { marker?: boolean }) {
  return (
    <tr data-m={marker ? "none" : undefined}>
      <td className="none" colSpan={5}>
        No items added yet
      </td>
    </tr>
  )
}

function SumBlock({ doc }: { doc: DocumentData }) {
  return (
    <div className="sum">
      <div>
        <span className="k">Amount in words</span>
        <div className="words">{amountInWords(doc.totalPesewas)}</div>
        {doc.notes ? (
          <div className="notes">
            <span className="k">Notes</span>
            {doc.notes}
          </div>
        ) : null}
      </div>
      <table className="totals">
        <tbody>
          <tr>
            <th>Subtotal</th>
            <td>{formatCedis(doc.subtotalPesewas)}</td>
          </tr>
          {doc.discountPesewas ? (
            <tr>
              <th>Discount</th>
              <td>− {formatCedis(doc.discountPesewas)}</td>
            </tr>
          ) : null}
          <tr>
            <th>
              {doc.taxLabel || "VAT"}
              {doc.taxRate ? ` (${formatQuantity(doc.taxRate)}%)` : ""}
            </th>
            <td>{doc.taxRate ? formatCedis(doc.taxPesewas) : "—"}</td>
          </tr>
          <tr className="grand">
            <th>TOTAL (GH₵)</th>
            <td>{formatCedis(doc.totalPesewas)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

function TailBlock({ doc, settings }: { doc: DocumentData; settings: CompanySettings }) {
  const banks = settings.paymentAccounts.filter((account) => account.kind === "BANK")
  // Mobile Money numbers under one account name print as one row, numbers stacked.
  const momo = new Map<string, string[]>()
  for (const account of settings.paymentAccounts) {
    if (account.kind !== "MOBILE_MONEY") continue
    momo.set(account.accountName, [...(momo.get(account.accountName) ?? []), account.accountNumber])
  }
  const showPayment = banks.length > 0 || momo.size > 0
  return (
    <div className="tail">
      <div className="lower">
        {showPayment ? (
          <div className="pay">
            <span className="k">Payment details</span>
            <table>
              <thead>
                <tr>
                  <th>Bank</th>
                  <th>Account name</th>
                  <th>Branch</th>
                  <th>Account No.</th>
                </tr>
              </thead>
              <tbody>
                {banks.map((bank) => (
                  <tr key={bank.id}>
                    <td>{bank.bankName}</td>
                    <td>{bank.accountName}</td>
                    <td>{bank.branch}</td>
                    <td className="acc">{bank.accountNumber}</td>
                  </tr>
                ))}
                {[...momo].map(([name, numbers]) => (
                  <tr key={name}>
                    <td>Mobile Money</td>
                    <td colSpan={2}>{name}</td>
                    <td className="acc">
                      {numbers.map((number, i) => (
                        <span key={number}>
                          {i ? <br /> : null}
                          {number}
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div />
        )}
        <div className="signs">
          <SignLine label="Prepared by" signatory={doc.preparedBy} />
          <SignLine label="Authorised by" signatory={doc.authorisedBy} />
        </div>
      </div>
      {settings.validityNote ? <div className="validity">{settings.validityNote}</div> : null}
    </div>
  )
}

function SignLine({ label, signatory }: { label: string; signatory: DocumentData["preparedBy"] }) {
  return (
    <div className="sign">
      <div className="sig">{signatory?.signature ? <img src={signatory.signature} alt="" /> : null}</div>
      <div className="sline">
        <b>{signatory?.name || " "}</b>
        <span>{label}</span>
      </div>
    </div>
  )
}
