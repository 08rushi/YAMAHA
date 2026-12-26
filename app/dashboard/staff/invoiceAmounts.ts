type InvoiceAmounts = {
  status: string;
  total_amount: number | string;
  credited?: number | string;
  payments: readonly { amount: number | string; status: string }[];
};

// Reject missing nested reads before they can look like unpaid invoices.
function validAmount(value: unknown): boolean {
  return (typeof value === 'number' || typeof value === 'string')
    && /^\d{1,10}(?:\.\d{1,2})?$/.test(String(value));
}

export function hasInvoiceAmounts(invoice: InvoiceAmounts | null): boolean {
  return Boolean(invoice && validAmount(invoice.total_amount)
    && (invoice.credited === undefined || (validAmount(invoice.credited) && Number(invoice.credited) <= Number(invoice.total_amount)))
    && ['draft', 'issued', 'partially_paid', 'paid', 'overdue', 'cancelled'].includes(invoice.status)
    && Array.isArray(invoice.payments)
    && invoice.payments.every(payment => payment && validAmount(payment.amount)
      && Number(payment.amount) > 0 && ['recorded', 'reversed'].includes(payment.status)));
}

const invoiceCurrency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export function formatPaise(paise: number): string {
  return invoiceCurrency.format(paise / 100);
}

export function summarizeInvoices<Invoice extends InvoiceAmounts>(invoices: readonly Invoice[]) {
  let billed = 0;
  let received = 0;
  let outstanding = 0;

  const rows = invoices.map((invoice) => {
    const total = Math.round(Number(invoice.total_amount) * 100);
    const payments = invoice.payments.reduce((sum, payment) => (
      payment.status === 'recorded' ? sum + Math.round(Number(payment.amount) * 100) : sum
    ), 0);
    const billable = invoice.status !== 'cancelled' && invoice.status !== 'draft';
    const credits = Math.round(Number(invoice.credited ?? 0) * 100);
    const balance = billable ? Math.max(0, total - credits - payments) : 0;

    if (billable) billed += total;
    received += payments;
    outstanding += balance;
    return { invoice, total, received: payments, balance, credits };
  });

  return { rows, billed, received, outstanding };
}
