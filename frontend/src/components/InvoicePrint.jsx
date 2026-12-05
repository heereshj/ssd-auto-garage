import "./InvoicePrint.css";

const formatCurrency = (amount) =>
  Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  });

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(`${value}`.length === 10 ? `${value}T00:00:00` : value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const formatDateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-IN");
};

const InvoicePrint = ({ invoice }) => {
  if (!invoice) return null;

  return (
    <div id="invoice-print-root">
      <div className="print-invoice">
        <header className="print-header">
          <div className="print-brand">
            {invoice.garageLogoUrl && (
              <img
                className="print-logo"
                src={invoice.garageLogoUrl}
                alt="Garage logo"
              />
            )}

            <div>
              <h1>{invoice.garageName || "Garage"}</h1>
              <p>{invoice.garageAddress || ""}</p>
              {invoice.garagePhone && <p>Phone: {invoice.garagePhone}</p>}
              {invoice.garageEmail && <p>Email: {invoice.garageEmail}</p>}
            </div>
          </div>

          <div className="print-invoice-heading">
            <h2>INVOICE</h2>
            <p><strong>Invoice No:</strong> {invoice.invoiceNumber}</p>
            <p><strong>Invoice Date:</strong> {formatDate(invoice.invoiceDate)}</p>
            <p><strong>Due Date:</strong> {formatDate(invoice.dueDate)}</p>
            <p><strong>Status:</strong> {(invoice.status || "UNKNOWN").replaceAll("_", " ")}</p>
          </div>
        </header>

        <div className="print-divider" />

        <section className="print-two-column">
          <div>
            <h3>Bill To</h3>
            <p><strong>{invoice.customerName || "—"}</strong></p>
            <p>{invoice.customerPhone || ""}</p>
            <p>{invoice.customerEmail || ""}</p>
            <p>{invoice.customerAddress || ""}</p>
          </div>

          <div>
            <h3>Vehicle & Job Details</h3>
            <p><strong>Vehicle:</strong> {invoice.vehicleNumber || "—"}</p>
            <p><strong>Model:</strong> {invoice.vehicleModel || "—"}</p>
            <p><strong>Type:</strong> {invoice.vehicleType || "—"}</p>
            <p><strong>Job Card:</strong> {invoice.jobCardNumber || "—"}</p>
          </div>
        </section>

        <section className="print-items-section">
          <h3>Services & Charges</h3>

          <table className="print-items-table">
            <thead>
              <tr>
                <th className="print-col-number">#</th>
                <th>Service / Description</th>
                <th className="print-col-qty">Qty</th>
                <th className="print-col-price">Unit Price</th>
                <th className="print-col-total">Amount</th>
              </tr>
            </thead>
            <tbody>
              {(invoice.items || []).map((item, index) => (
                <tr key={item.id || index}>
                  <td>{index + 1}</td>
                  <td>
                    <strong>{item.serviceName || "Service"}</strong>
                    {item.description && <div>{item.description}</div>}
                  </td>
                  <td>{item.quantity ?? 0}</td>
                  <td>{formatCurrency(item.unitPrice)}</td>
                  <td>{formatCurrency(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="print-summary">
          <div className="print-summary-row">
            <span>Subtotal</span>
            <span>{formatCurrency(invoice.subtotal)}</span>
          </div>

          <div className="print-summary-row">
            <span>Discount</span>
            <span>{formatCurrency(invoice.discountAmount)}</span>
          </div>

          <div className="print-summary-row print-total">
            <strong>Total Amount</strong>
            <strong>{formatCurrency(invoice.totalAmount)}</strong>
          </div>

          <div className="print-summary-row">
            <span>Amount Paid</span>
            <span>{formatCurrency(invoice.amountPaid)}</span>
          </div>

          <div className="print-summary-row print-balance">
            <strong>Balance Due</strong>
            <strong>{formatCurrency(invoice.balanceAmount)}</strong>
          </div>
        </section>

        <section className="print-payment-section">
          <h3>Payment History</h3>

          {invoice.payments?.length ? (
            <table className="print-items-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th className="print-col-total">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.payments.map((payment, index) => (
                  <tr key={payment.id || index}>
                    <td>{formatDateTime(payment.paymentDate)}</td>
                    <td>{payment.paymentMethod || "—"}</td>
                    <td>{payment.transactionReference || "—"}</td>
                    <td>{formatCurrency(payment.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No payments recorded.</p>
          )}
        </section>

        {invoice.notes && (
          <section className="print-notes">
            <h3>Notes</h3>
            <p>{invoice.notes}</p>
          </section>
        )}

        <footer className="print-footer">
          <p>{invoice.garageInvoiceFooter || "Thank you for visiting us!"}</p>
          <small>Generated by SSD Garage OS</small>
        </footer>
      </div>
    </div>
  );
};

export default InvoicePrint;
