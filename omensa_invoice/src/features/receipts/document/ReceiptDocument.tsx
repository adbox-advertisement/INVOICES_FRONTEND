import { OmensaLogo } from "@/components/brand/OmensaLogo"
import { PrintCopy, ScaledPages } from "@/components/print/print"
import type { CompanySettings } from "@/features/settings"
import { formatDate } from "@/lib/dates"
import { amountInWords, formatCedis } from "@/lib/money"
import { METHOD_LABEL, METHODS, paymentFor, REFERENCE_LABEL } from "../lib"
import type { Receipt } from "../types"
import "./receipt-document.css"

/** The official receipt, A5 landscape. The preview scales to fit; `printable` adds the copy a print shows. */
export function ReceiptDocument({ receipt, settings, printable = false, className }: { receipt: Receipt; settings: CompanySettings; printable?: boolean; className?: string }) {
  const sheet = <ReceiptSheet receipt={receipt} settings={settings} />
  return (
    <>
      <ScaledPages className={className}>
        <div className="omx-rc on-screen">{sheet}</div>
      </ScaledPages>
      {printable ? (
        <PrintCopy className="omx-rc" pageSize="A5">
          {sheet}
        </PrintCopy>
      ) : null}
    </>
  )
}

function ReceiptSheet({ receipt, settings }: { receipt: Receipt; settings: CompanySettings }) {
  const lines = settings.productLines.map((line) => line.trim()).filter(Boolean)
  const phones = settings.phones.map((phone) => phone.trim()).filter(Boolean)
  const referenceLabel = REFERENCE_LABEL[receipt.method]
  const clear = receipt.balanceAfterPesewas === 0
  return (
    <div className="rc-sheet">
      <div className="rc-top" />
      <div className="rc-body">
        <div className="rc-hd">
          <div className="rc-brand">
            <OmensaLogo className="rc-logo" title={settings.name} />
            <div className="rc-tag">
              {settings.tagline ? <div className="rc-tagline">{settings.tagline}</div> : null}
              {lines.length ? (
                <div className="rc-lines">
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
          <div className="rc-title">
            <div className="eyebrow">OFFICIAL</div>
            <h1>RECEIPT</h1>
            <div className="no">
              No.<b>{receipt.numberFormatted}</b>
            </div>
          </div>
        </div>

        <div className="rc-contact">
          {settings.primaryAddress ? (
            <span>
              <b>{settings.primaryAddressLabel || "Address"}</b>
              {settings.primaryAddress}
            </span>
          ) : null}
          {phones.length ? (
            <span>
              <b>Call us</b>
              {phones.slice(0, 3).join(" · ")}
            </span>
          ) : null}
        </div>

        <div className="rc-main">
          <div>
            <div className="rc-field">
              <span className="k">Received from</span>
              <div className="v name">{receipt.receivedFrom.name}</div>
              {receipt.receivedFrom.phone ? <div className="sub">Tel {receipt.receivedFrom.phone}</div> : null}
            </div>
            <div className="rc-field">
              <span className="k">The sum of</span>
              <div className="v words">{amountInWords(receipt.amountPesewas)}</div>
            </div>
            <div className="rc-field">
              <span className="k">Being</span>
              <div className="v">
                {paymentFor(receipt)} of {receipt.invoice.type === "PROFORMA" ? "Pro Forma" : "Invoice"} No. {receipt.invoice.numberFormatted} of {formatDate(receipt.invoice.issueDate)}
              </div>
              {receipt.notes ? <div className="sub">{receipt.notes}</div> : null}
            </div>
            <div className="rc-field">
              <span className="k">Paid by</span>
              <div className="rc-methods">
                {METHODS.map((method) => (
                  <span key={method} className={`rc-method${method === receipt.method ? " on" : ""}`}>
                    <span className="box" />
                    {METHOD_LABEL[method]}
                  </span>
                ))}
              </div>
              {referenceLabel && receipt.reference ? (
                <div className="rc-ref">
                  {referenceLabel}: <b>{receipt.reference}</b>
                </div>
              ) : null}
            </div>
          </div>

          <div>
            <div className="rc-amount">
              <span>Amount received</span>
              <b>GH₵ {formatCedis(receipt.amountPesewas)}</b>
            </div>
            <dl className="rc-ledger">
              <dt>Date</dt>
              <dd>{formatDate(receipt.receivedOn)}</dd>
              <dt>Invoice total</dt>
              <dd>{formatCedis(receipt.invoiceTotalPesewas)}</dd>
              <dt>Received before</dt>
              <dd>{receipt.previouslyReceivedPesewas ? formatCedis(receipt.previouslyReceivedPesewas) : "—"}</dd>
              <dt>This receipt</dt>
              <dd>{formatCedis(receipt.amountPesewas)}</dd>
              <dt className="bal">Balance</dt>
              <dd className={`bal${clear ? " clear" : ""}`}>{clear ? "Nil" : formatCedis(receipt.balanceAfterPesewas)}</dd>
            </dl>
          </div>
        </div>

        <div className="rc-sign">
          <div className="rc-note">{clear ? "The invoice above is paid in full." : `GH₵ ${formatCedis(receipt.balanceAfterPesewas)} remains to be paid on this invoice.`}</div>
          <div>
            <div className="rc-sig">{receipt.receivedBy?.signature ? <img src={receipt.receivedBy.signature} alt="" /> : null}</div>
            <div className="rc-sline">
              <b>{receipt.receivedBy?.name || " "}</b>
              <span>Received by</span>
            </div>
          </div>
        </div>

        {receipt.status === "VOID" ? <div className="rc-stamp void">VOID</div> : clear ? <div className="rc-stamp">PAID IN FULL</div> : null}
      </div>
      <div className="rc-foot">
        <span>{settings.footerMessage}</span>
        <span className="kind">Official receipt</span>
      </div>
    </div>
  )
}
