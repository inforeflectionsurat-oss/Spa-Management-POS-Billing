import React, { useState, useMemo } from 'react';
import Card from '../components/Card';
import { useAppContext } from '../contexts/AppContext';
import { QrCode, Printer, Scan } from 'lucide-react';
import type { BarcodeSettings as BarcodeSettingsType } from '../types';

// Placeholder for a barcode generation library/component
const BarcodeDisplay: React.FC<{ value: string }> = ({ value }) => {
  if (!value) return null;
  // In a real app, you would use a library like jsbarcode or react-barcode
  return (
    <div className="flex flex-col items-center justify-center border border-gray-300 dark:border-gray-600 p-2 rounded-md bg-white dark:bg-gray-700">
      <div className="text-4xl font-mono p-4">BARCODE</div> {/* Visual representation */}
      <p className="text-sm font-mono mt-1">{value}</p>
    </div>
  );
};

const BarcodeSettings: React.FC = () => {
  const { settings, setSettings, services, updateService } = useAppContext();
  const [localBarcodeSettings, setLocalBarcodeSettings] = useState<BarcodeSettingsType>(settings.barcode);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [currentBarcodeValue, setCurrentBarcodeValue] = useState('');
  const [labelsToPrint, setLabelsToPrint] = useState(1);

  const products = useMemo(() => services.filter(s => s.type === 'product'), [services]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setLocalBarcodeSettings(prev => ({ ...prev, [name]: value as any })); // Type assertion for simplicity
  };

  const handleProductSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const productId = e.target.value;
    setSelectedProductId(productId);
    const selectedProduct = products.find(p => p.id === productId);
    if (selectedProduct?.barcodeValue) {
      setCurrentBarcodeValue(selectedProduct.barcodeValue);
    } else {
      // Generate a simple placeholder barcode value
      setCurrentBarcodeValue(`PROD-${productId.slice(-4)}-${Date.now().toString().slice(-4)}`);
    }
  };

  const handleGenerateAndAssignBarcode = () => {
    if (!selectedProductId || !currentBarcodeValue) {
      alert('Please select a product and ensure a barcode value is present.');
      return;
    }

    const productToUpdate = services.find(s => s.id === selectedProductId);
    if (productToUpdate && productToUpdate.type === 'product') {
        updateService({ ...productToUpdate, barcodeValue: currentBarcodeValue });
        alert(`Barcode ${currentBarcodeValue} assigned to product ${productToUpdate.name}.`);
    } else {
        alert('Selected item is not a valid product or not found.');
    }
  };

  const handlePrintLabels = () => {
    if (!selectedProductId || !currentBarcodeValue) {
      alert('Please select a product and assign a barcode before printing.');
      return;
    }
    // In a real application, this would open a new window/iframe with print-ready labels
    alert(`Printing ${labelsToPrint} labels for product ${products.find(p => p.id === selectedProductId)?.name} with barcode ${currentBarcodeValue}. (Conceptual)`);
    // Example of a print window (conceptual)
    const printWindow = window.open('', '', 'height=600,width=800');
    if (printWindow) {
        printWindow.document.write(`
            <html>
                <head>
                    <title>Barcode Labels</title>
                    <style>
                        body { font-family: sans-serif; margin: 20px; }
                        .label-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; page-break-inside: avoid; }
                        .label { border: 1px solid #ccc; padding: 10px; text-align: center; }
                        .barcode-text { font-family: 'Source Code Pro', monospace; font-size: 12px; margin-top: 5px; }
                        @media print {
                            body { margin: 0; }
                            .label-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(80mm, 1fr)); gap: 5mm; }
                            .label { border: none; padding: 2mm; margin: 0; }
                        }
                    </style>
                </head>
                <body>
                    <h1>Barcode Labels</h1>
                    <div class="label-grid">
                        ${Array.from({ length: labelsToPrint }).map(() => `
                            <div class="label">
                                <p class="font-bold">${products.find(p => p.id === selectedProductId)?.name}</p>
                                <div style="font-size: 20px; font-family: 'Source Code Pro', monospace; margin: 10px 0;">${currentBarcodeValue}</div>
                                <p class="barcode-text">${currentBarcodeValue}</p>
                            </div>
                        `).join('')}
                    </div>
                </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
    }
  };


  const handleSaveSettings = () => {
    setSettings(prev => ({ ...prev, barcode: localBarcodeSettings }));
    alert('Barcode Settings saved successfully!');
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">Barcode Settings</h2>

      <Card title="Barcode Generation" icon={<QrCode size={20} />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Select Product</label>
              <select value={selectedProductId} onChange={handleProductSelect} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                <option value="">Select a product</option>
                {products.map(product => (
                  <option key={product.id} value={product.id}>{product.name}</option>
                ))}
              </select>
            </div>
            {selectedProductId && (
                <>
                    <div>
                        <label className="block text-sm font-medium mb-1">Barcode Value</label>
                        <input type="text" value={currentBarcodeValue} onChange={(e) => setCurrentBarcodeValue(e.target.value)} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                    </div>
                    <button onClick={handleGenerateAndAssignBarcode} className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 flex items-center justify-center space-x-2">
                        <Scan size={20} /><span>Generate & Assign Barcode</span>
                    </button>
                </>
            )}
          </div>
          <div className="flex flex-col items-center justify-center">
            <h4 className="font-semibold text-gray-700 dark:text-gray-300 mb-2">Barcode Preview</h4>
            <BarcodeDisplay value={currentBarcodeValue} />
          </div>
        </div>
      </Card>

      <Card title="Barcode Print Settings" icon={<Printer size={20} />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium mb-1">Barcode Format</label>
                    <select name="barcodeFormat" value={localBarcodeSettings.barcodeFormat} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                        <option value="CODE128">CODE 128</option>
                        <option value="CODE39">CODE 39</option>
                        <option value="EAN13">EAN 13</option>
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Default Label Size</label>
                    <select name="defaultLabelSize" value={localBarcodeSettings.defaultLabelSize} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                        <option value="small">Small</option>
                        <option value="medium">Medium</option>
                        <option value="large">Large</option>
                    </select>
                </div>
            </div>
            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium mb-1">Number of Labels to Print</label>
                    <input type="number" min="1" value={labelsToPrint} onChange={(e) => setLabelsToPrint(parseInt(e.target.value) || 1)} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                </div>
                <button onClick={handlePrintLabels} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center justify-center space-x-2">
                    <Printer size={20} /><span>Print Labels</span>
                </button>
            </div>
        </div>
      </Card>

      <Card title="Product-wise Barcode Linking" icon={<Scan size={20} />}>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b dark:border-gray-600">
              <tr>
                <th className="p-2">Product Name</th>
                <th className="p-2">Barcode Value</th>
                <th className="p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.filter(p => p.barcodeValue).map((product, index) => { // Filter products that actually have a barcode
                  return (
                    <tr key={product.id} className="border-b dark:border-gray-700">
                      <td className="p-2">{product.name}</td>
                      <td className="p-2 font-mono text-xs">{product.barcodeValue}</td>
                      <td className="p-2">
                        <button onClick={() => { setSelectedProductId(product.id); setCurrentBarcodeValue(product.barcodeValue!); }} className="text-blue-500 hover:text-blue-700 mr-2">Edit</button>
                        <button onClick={() => {
                            // Clear the barcode value for this product
                            updateService({...product, barcodeValue: undefined});
                            if (selectedProductId === product.id) { // If currently editing this product, clear inputs
                                setSelectedProductId('');
                                setCurrentBarcodeValue('');
                            }
                        }} className="text-red-500 hover:text-red-700">Remove</button>
                      </td>
                    </tr>
                  );
                })
              }
              {products.filter(p => p.barcodeValue).length === 0 && (
                <tr>
                  <td colSpan={3} className="p-4 text-center text-gray-500">No products linked to barcodes yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-6 text-right">
        <button onClick={handleSaveSettings} className="bg-teal-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-teal-700 transition-colors">
          Save Barcode Settings
        </button>
      </div>
    </div>
  );
};

export default BarcodeSettings;