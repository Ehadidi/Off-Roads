'use client';

import { useEffect, useState, useCallback } from 'react';
import { useLocale } from '@/app/contexts/LocaleContext';
import { api } from '@/lib/api-client';
import Button from '@/app/components/Button';
import Loader from '@/app/components/Loader';
import Modal from '@/app/components/Modal';

interface Invoice {
  provider?: {
    name?: string;
    email?: string;
    tax_number?: string;
    commercial_register?: string;
    address?: string | null;
  };
  platform?: {
    name?: string;
    email?: string;
    tax_number?: string;
    commercial_register?: string;
    address?: string | null;
  };
  invoice_number: string;
  settlement_reference: string | number;
  financial_period?: {
    from_date?: string;
    to_date?: string;
    label?: string;
  };
  issue_date: string;
  subtotal?: string;
  total?: string;
  vat_amount?: string;
  settlement_id?: number;
  action?: {
    show_invoice?: boolean;
  };
  file_url?: string;
  [key: string]: unknown;
}

interface InvoicesResponse {
  key: string;
  msg: string;
  data: {
    invoices: Invoice[];
    [key: string]: unknown;
  };
}

export default function Invoices() {
  const { t } = useLocale();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  useEffect(() => {
    document.title = `OFF ROADS | ${t('invoices.pageTitle')}`;
  }, [t]);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<InvoicesResponse>('provider/financial/invoices');
      setInvoices(res.data?.invoices ?? []);
    } catch {
      setError(t('errors.fetchFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const formatFinancialPeriod = (invoice: Invoice) => {
    if (invoice.financial_period?.label) return invoice.financial_period.label;

    const fromDate = invoice.financial_period?.from_date;
    const toDate = invoice.financial_period?.to_date;
    if (fromDate && toDate) return `${fromDate} - ${toDate}`;

    return fromDate || toDate || '-';
  };

  const readInvoiceField = (invoice: Invoice, key: string) => {
    const value = invoice[key];
    if (value === undefined || value === null || value === '') return '-';
    return String(value);
  };

  const readInvoiceFirstAvailable = (invoice: Invoice, keys: string[]) => {
    for (const key of keys) {
      const value = invoice[key];
      if (value !== undefined && value !== null && value !== '') return String(value);
    }
    return '-';
  };

  const closeInvoicePreview = () => setSelectedInvoice(null);

  return (
    <div className="p-8">
      <div className="w-full">
        <div className="mb-6 text-right">
          <h1 className="text-2xl leading-tight font-bold text-secondary mb-2">{t('invoices.pageTitle')}</h1>
          <p className="text-[13px] text-gray-600">{t('invoices.pageSubtitle')}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {loading ? (
          <div className="py-16">
            <Loader size="md" />
          </div>
        ) : error ? (
          <div className="py-16 text-center text-red-500 text-[13px]">{error}</div>
        ) : invoices.length === 0 ? (
          <div className="py-16 text-center text-gray-400 text-[13px]">{t('invoices.noInvoices')}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px]">
              <thead className="bg-secondary text-white">
                <tr>
                  <th className="text-right py-4 px-4 text-[13px] whitespace-nowrap">{t('invoices.invoiceNumber')}</th>
                  <th className="text-right py-4 px-4 text-[13px] whitespace-nowrap">{t('invoices.issueDate')}</th>
                  <th className="text-right py-4 px-4 text-[13px] whitespace-nowrap">{t('invoices.companyData')}</th>
                  <th className="text-right py-4 px-4 text-[13px] whitespace-nowrap">{t('invoices.platformData')}</th>
                  <th className="text-right py-4 px-4 text-[13px] whitespace-nowrap">{t('invoices.settlementRequestNumber')}</th>
                  <th className="text-right py-4 px-4 text-[13px] whitespace-nowrap">{t('invoices.financialPeriod')}</th>
                  <th className="text-center py-4 px-4 text-[13px] whitespace-nowrap">{t('invoices.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-[#F7F7F8]">
                {invoices.map((invoice, index) => (
                  <tr key={`${invoice.invoice_number}-${index}`} className="hover:bg-gray-100/70 transition-colors">
                    <td className="py-4 px-4 text-[13px] font-bold text-secondary whitespace-nowrap">{invoice.invoice_number}</td>
                    <td className="py-4 px-4 text-[13px] text-gray-700 whitespace-nowrap">{invoice.issue_date}</td>
                    <td className="py-4 px-4 text-[13px] text-gray-700 whitespace-nowrap">{invoice.provider?.name || '-'}</td>
                    <td className="py-4 px-4 text-[13px] text-gray-700 whitespace-nowrap">{invoice.platform?.name || '-'}</td>
                    <td className="py-4 px-4 text-[13px] text-gray-700 whitespace-nowrap">{invoice.settlement_reference ?? '-'}</td>
                    <td className="py-4 px-4 text-[13px] text-gray-700 whitespace-nowrap">{formatFinancialPeriod(invoice)}</td>
                    <td className="py-4 px-4 text-[13px] text-center">
                      {invoice.action?.show_invoice ? (
                        <Button
                          variant="primary"
                          size="sm"
                          className="rounded-lg px-5 py-1.5 text-[13px]"
                          onClick={() => setSelectedInvoice(invoice)}
                        >
                          {t('invoices.viewInvoice')}
                        </Button>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={!!selectedInvoice} onClose={closeInvoicePreview} size="lg">
        {selectedInvoice && (
          <div className="p-8" dir="rtl">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-gray-200">
              <div>
                {/* <p className="text-[13px] text-gray-500 mb-1">{t('invoices.invoiceNumber')}</p> */}
                <p className="text-[13px] font-bold text-secondary">{selectedInvoice.invoice_number || '-'}</p>
              </div>
              <div>
                {/* <p className="text-[13px] text-gray-500 mb-1">{t('invoices.issueDate')}</p> */}
                <p className="text-[13px] font-bold text-secondary">{selectedInvoice.issue_date || '-'}</p>
              </div>
              <div>
                {/* <p className="text-[13px] text-gray-500 mb-1">{t('invoices.previewEmail')}</p> */}
                <p className="text-[13px] font-bold text-secondary">{selectedInvoice.platform?.email || readInvoiceField(selectedInvoice, 'email')}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-5 mt-6">
              <div className="space-y-4">
                <div>
                  <p className="text-[13px] font-bold text-secondary">{t('invoices.companyName')}</p>
                  <p className="text-[13px] text-gray-600">{selectedInvoice.provider?.name || readInvoiceField(selectedInvoice, 'company_name')}</p>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-secondary">{t('invoices.taxNumber')}</p>
                  <p className="text-[13px] text-gray-600">{selectedInvoice.provider?.tax_number || readInvoiceField(selectedInvoice, 'tax_number')}</p>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-secondary">{t('invoices.platformData')}</p>
                  <p className="text-[13px] text-gray-600">{selectedInvoice.platform?.name || readInvoiceField(selectedInvoice, 'platform_name')}</p>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-secondary">{t('invoices.settlementRequestNumber')}</p>
                  <p className="text-[13px] text-gray-600">{selectedInvoice.settlement_reference ?? '-'}</p>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-secondary">{t('invoices.subtotal')}</p>
                  <p className="text-[13px] text-gray-600">{selectedInvoice.subtotal ?? '-'} {t('invoices.sar')}</p>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-secondary">{t('invoices.vatAmount')}</p>
                  <p className="text-[13px] text-gray-600">{selectedInvoice.vat_amount ?? '-'} {t('invoices.sar')}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-[13px] font-bold text-secondary">{t('invoices.commercialRegisterNumber')}</p>
                  <p className="text-[13px] text-gray-600">
                    {selectedInvoice.provider?.commercial_register || readInvoiceFirstAvailable(selectedInvoice, ['commercial_register_number', 'commercial_register'])}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-secondary">{t('invoices.address')}</p>
                  <p className="text-[13px] text-gray-600">{selectedInvoice.provider?.address || readInvoiceField(selectedInvoice, 'address')}</p>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-secondary">{t('invoices.financialPeriod')}</p>
                  <p className="text-[13px] text-gray-600">{formatFinancialPeriod(selectedInvoice)}</p>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-secondary">{t('invoices.vatRate')}</p>
                  <p className="text-[13px] text-gray-600">{readInvoiceField(selectedInvoice, 'vat_rate')}</p>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-secondary">{t('invoices.total')}</p>
                  <p className="text-[13px] text-gray-600">{selectedInvoice.total ?? '-'} {t('invoices.sar')}</p>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-secondary">{t('invoices.paymentMethod')}</p>
                  <p className="text-[13px] text-gray-600">{readInvoiceField(selectedInvoice, 'payment_method')}</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-8">
              {selectedInvoice.file_url && (
                <a href={selectedInvoice.file_url as string} target="_blank" rel="noopener noreferrer">
                  <Button variant="primary" size="sm" className="rounded-lg px-5 py-1.5 text-[13px]">
                    {t('invoices.downloadInvoice')}
                  </Button>
                </a>
              )}
              <Button variant="secondary" size="sm" className="rounded-lg px-5 py-1.5 text-[13px]" onClick={closeInvoicePreview}>
                {t('common.close')}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
