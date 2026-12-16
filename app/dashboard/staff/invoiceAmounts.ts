type InvoiceAmounts = {
  status: string;
  total_amount: number | string;
  payments: readonly { amount: number | string; status: string }[];
};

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
    const cancelled = invoice.status === 'cancelled';
    const balance = cancelled ? 0 : Math.max(0, total - payments);

    if (!cancelled) billed += total;
    received += payments;
    outstanding += balance;
    return { invoice, total, received: payments, balance };
  });

  return { rows, billed, received, outstanding };
}
