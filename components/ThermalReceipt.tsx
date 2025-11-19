import React from 'react';
import type { Invoice, AppSettings, Service, Employee } from '../types';

interface ThermalReceiptProps {
  invoice: Invoice;
  settings: AppSettings;
  services: Service[];
  employees: Employee[];
}

const ThermalReceipt: React.FC<ThermalReceiptProps> = ({ invoice, settings, services, employees }) => {
  const { thermalPrint: thermalPrintSettings, companyDetails } = settings;
  const { defaultCurrencySymbol, isTaxInclusive } = settings.generalApp;
  const fontStyle = { fontFamily: "'Source Code Pro', monospace" };

  const companyLogoToUse = thermalPrintSettings.companyLogo || companyDetails.logo;

  const displaySubtotal = isTaxInclusive ? invoice.total / (1 + (settings.vatRate / 100)) : invoice.subtotal;
  const displayTaxableAmount = invoice.subtotal - invoice.discount;
  const displayTax = invoice.taxAmount;
  const displayTotal = invoice.total;

  return (
    <div className="bg-white text-black p-4 max-w-xs mx-auto" style={fontStyle}>
      <div className="text-center">
        {companyLogoToUse && (
          <img src={companyLogoToUse} alt="Company Logo" className="mx-auto h-16 object-contain mb-2" />
        )}
        <h1 style={{ fontSize: `${thermalPrintSettings.orgNameFontSize}px` }} className="font-bold leading-tight">{companyDetails.spaName}</h1>
        {thermalPrintSettings.printCompanyDetails && (
          <>
            <p style={{ fontSize: `${thermalPrintSettings.companyNameFontSize}px` }} className="leading-tight">{companyDetails.addressLine1}</p>
            <p className="text-xs">{companyDetails.city}, {companyDetails.state} {companyDetails.zipCode}</p>
            <p className="text-xs">Phone: {companyDetails.phone}</p>
          </>
        )}
      </div>
      
      <div className="border-t border-b border-black border-dashed my-2 py-1 text-xs">
        <div className="flex justify-between">
            <span>Invoice ID:</span>
            <span>{invoice.id}</span>
        </div>
        <div className="flex justify-between">
            <span>Date:</span>
            <span>{new Date(invoice.date).toLocaleString()}</span>
        </div>
         <div className="flex justify-between">
            <span>Customer:</span>
            <span>{invoice.customerName}</span>
        </div>
        <div className="flex justify-between">
            <span>Payment Mode:</span>
            <span className="capitalize">{invoice.paymentMode}</span>
        </div>
      </div>
      
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-black border-dashed">
            <th className="text-left pb-1">Item</th>
            <th className="text-right pb-1">Price</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item, index) => {
            const service = services.find(s => s.id === item.serviceId);
            return (
              <React.Fragment key={index}>
                <tr>
                  <td className="pt-1">{service?.name || 'Unknown Item'}</td>
                  <td className="text-right pt-1">{defaultCurrencySymbol}{item.price.toFixed(2)}</td>
                </tr>
                {thermalPrintSettings.printItemDescription && (
                    <tr>
                        <td colSpan={2} className="text-gray-600 pl-2 pb-1 text-[10px]">
                            Desc: {service?.name}
                        </td>
                    </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
      
      <div className="border-t border-black border-dashed mt-2 pt-1 text-xs space-y-1">
        <div className="flex justify-between">
            <span>Subtotal ({isTaxInclusive ? 'Inclusive of Tax' : 'Exclusive of Tax'}):</span>
            <span>{defaultCurrencySymbol}{invoice.subtotal.toFixed(2)}</span>
        </div>
         <div className="flex justify-between">
            <span>Discount:</span>
            <span>-{defaultCurrencySymbol}{invoice.discount.toFixed(2)}</span>
        </div>
        {thermalPrintSettings.printTaxableAmount && (
           <div className="flex justify-between">
                <span>Taxable Amount:</span>
                <span>{defaultCurrencySymbol}{(invoice.subtotal - invoice.discount).toFixed(2)}</span>
           </div>
        )}
        <div className="flex justify-between">
            <span>Tax ({settings.vatRate}%):</span>
            <span>{defaultCurrencySymbol}{invoice.taxAmount.toFixed(2)}</span>
        </div>
         {thermalPrintSettings.showCashReceived && (
            <div className="flex justify-between">
                <span>Amount Paid:</span>
                <span>{defaultCurrencySymbol}{invoice.total.toFixed(2)}</span>
            </div>
        )}
        <div className="flex justify-between font-bold text-sm border-t border-black border-dashed mt-1 pt-1">
            <span>TOTAL:</span>
            <span>{defaultCurrencySymbol}{invoice.total.toFixed(2)}</span>
        </div>
      </div>

      <div className="text-center mt-4 text-xs">
          {thermalPrintSettings.printTerms && (
            <p className="italic mb-2">{thermalPrintSettings.notes}</p>
          )}
          {thermalPrintSettings.showPaymentQR && (
              <div className="flex flex-col items-center">
                  <p>Scan to Pay</p>
                  <div className="w-24 h-24 bg-gray-300 my-1 flex items-center justify-center text-[10px] text-gray-500">QR Placeholder</div>
              </div>
          )}
          {thermalPrintSettings.showGoogleReviewsQR && (
              <div className="flex flex-col items-center mt-2">
                  <p>Leave a Review!</p>
                  <div className="w-24 h-24 bg-gray-300 my-1 flex items-center justify-center text-[10px] text-gray-500">QR Placeholder</div>
              </div>
          )}
      </div>
    </div>
  );
};

export default ThermalReceipt;