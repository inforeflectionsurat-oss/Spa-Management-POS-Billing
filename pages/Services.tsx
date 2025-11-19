import React, { useState, useMemo, useCallback } from 'react';
import { useAppContext } from '../contexts/AppContext';
import type { Service, ServiceCategory, ServiceSubCategory, ProductCategory, ConsumableItem } from '../types';
import Card from '../components/Card';
import { Package, Plus, Edit, Trash2, Tag, Layers, Settings2, Image, Percent, DollarSign, Barcode, Warehouse, Calendar, FlaskConical, X, Link, Eye, EyeOff, Save } from 'lucide-react'; // Added icons and Save

interface NewItemFormState extends Omit<Service, 'id'> {
    // These fields will be dynamically set/unset based on 'type'
}

const initialFormState: NewItemFormState = {
    name: '',
    price: 0,
    type: 'service',
    isActive: true, // Default to active
    // Service-specific defaults
    categoryId: '',
    subCategoryId: '',
    defaultDurationMinutes: 60,
    commissionType: 'percentage',
    commissionValue: 0.0,
    roomRequired: false,
    description: '',
    imageUrl: null,
    taxRate: 0,
    consumables: [],
    // Product-specific defaults
    productCategoryId: '',
    supplier: '',
    purchasePrice: 0,
    stock: 0,
    reorderLevel: 0,
    barcodeValue: '',
    unit: '',
    expiryDate: null,
    // Package-specific defaults
    packageItems: [],
};

// Sub-components for better organization
const CategoryManagementModal: React.FC<{
  type: 'service' | 'product';
  onClose: () => void;
  categories: ServiceCategory[] | ProductCategory[];
  subCategories?: ServiceSubCategory[];
  setCategories: React.Dispatch<React.SetStateAction<ServiceCategory[] | ProductCategory[]>>;
  setSubCategories?: React.Dispatch<React.SetStateAction<ServiceSubCategory[]>>;
}> = ({ type, onClose, categories, subCategories, setCategories, setSubCategories }) => {
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newSubCategoryName, setNewSubCategoryName] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingSubCategoryId, setEditingSubCategoryId] = useState<string | null>(null);

  const handleAddCategory = () => {
    if (newCategoryName.trim()) {
      const newCat = { id: `${type.toUpperCase()}-CAT-${Date.now()}`, name: newCategoryName.trim() };
      setCategories(prev => [...prev, newCat as any]); // Type assertion for simplicity
      setNewCategoryName('');
    }
  };

  const handleEditCategory = (category: ServiceCategory | ProductCategory) => {
    setEditingCategoryId(category.id);
    setNewCategoryName(category.name);
  };

  const handleUpdateCategory = () => {
    if (editingCategoryId && newCategoryName.trim()) {
      setCategories(prev => prev.map(cat => cat.id === editingCategoryId ? { ...cat, name: newCategoryName.trim() } : cat) as any);
      setEditingCategoryId(null);
      setNewCategoryName('');
    }
  };

  const handleDeleteCategory = (id: string) => {
    if (confirm(`Are you sure you want to delete this ${type} category? This will also remove any associated subcategories.`)) {
      setCategories(prev => prev.filter(cat => cat.id !== id) as any);
      if (setSubCategories) {
        setSubCategories(prev => prev.filter(sub => sub.categoryId !== id));
      }
      // Note: In a real app, you'd also need to update items that belonged to this category.
    }
  };

  const handleAddSubCategory = () => {
    if (newSubCategoryName.trim() && selectedCategoryId && setSubCategories) {
      const newSubCat = { id: `SUBCAT-${Date.now()}`, categoryId: selectedCategoryId, name: newSubCategoryName.trim() };
      setSubCategories(prev => [...prev, newSubCat]);
      setNewSubCategoryName('');
    }
  };

  const handleEditSubCategory = (subCategory: ServiceSubCategory) => {
    setEditingSubCategoryId(subCategory.id);
    setNewSubCategoryName(subCategory.name);
    setSelectedCategoryId(subCategory.categoryId);
  };

  const handleUpdateSubCategory = () => {
    if (editingSubCategoryId && newSubCategoryName.trim() && selectedCategoryId && setSubCategories) {
      setSubCategories(prev => prev.map(sub => sub.id === editingSubCategoryId ? { ...sub, name: newSubCategoryName.trim(), categoryId: selectedCategoryId } : sub));
      setEditingSubCategoryId(null);
      setNewSubCategoryName('');
      setSelectedCategoryId('');
    }
  };

  const handleDeleteSubCategory = (id: string) => {
    if (confirm('Are you sure you want to delete this subcategory?')) {
      if (setSubCategories) {
        setSubCategories(prev => prev.filter(sub => sub.id !== id));
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 overflow-y-auto p-4">
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-2xl shadow-xl my-8">
        <h3 className="text-xl font-bold mb-4 capitalize">{type} Category Management</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          {/* Main Categories */}
          <div className="space-y-4">
            <h4 className="font-semibold text-lg flex items-center"><Layers size={20} className="mr-2" /> Categories</h4>
            <div className="flex space-x-2">
              <input type="text" placeholder="New Category Name" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} className="flex-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              {editingCategoryId ? (
                <button onClick={handleUpdateCategory} className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700"><Save size={20} /></button>
              ) : (
                <button onClick={handleAddCategory} className="bg-teal-600 text-white p-2 rounded-lg hover:bg-teal-700"><Plus size={20} /></button>
              )}
            </div>
            <ul className="space-y-2 max-h-40 overflow-y-auto border dark:border-gray-700 p-2 rounded-md">
              {categories.map(cat => (
                <li key={cat.id} className="flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 p-2 rounded-md">
                  <span>{cat.name}</span>
                  <div>
                    <button onClick={() => handleEditCategory(cat)} className="text-blue-500 hover:text-blue-700 mr-2"><Edit size={16} /></button>
                    <button onClick={() => handleDeleteCategory(cat.id)} className="text-red-500 hover:text-red-700"><Trash2 size={16} /></button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Subcategories (only for services) */}
          {type === 'service' && subCategories && setSubCategories && (
            <div className="space-y-4">
              <h4 className="font-semibold text-lg flex items-center"><Settings2 size={20} className="mr-2" /> Subcategories</h4>
              <div>
                <select value={selectedCategoryId} onChange={(e) => setSelectedCategoryId(e.target.value)} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 mb-2">
                  <option value="">Select Parent Category</option>
                  {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                </select>
                <div className="flex space-x-2">
                  <input type="text" placeholder="New Subcategory Name" value={newSubCategoryName} onChange={(e) => setNewSubCategoryName(e.target.value)} className="flex-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                  {editingSubCategoryId ? (
                    <button onClick={handleUpdateSubCategory} className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700"><Save size={20} /></button>
                  ) : (
                    <button onClick={handleAddSubCategory} className="bg-teal-600 text-white p-2 rounded-lg hover:bg-teal-700" disabled={!selectedCategoryId}><Plus size={20} /></button>
                  )}
                </div>
              </div>
              <ul className="space-y-2 max-h-40 overflow-y-auto border dark:border-gray-700 p-2 rounded-md">
                {subCategories.filter(sub => sub.categoryId === selectedCategoryId).map(sub => (
                  <li key={sub.id} className="flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 p-2 rounded-md">
                    <span>{sub.name}</span>
                    <div>
                      <button onClick={() => handleEditSubCategory(sub)} className="text-blue-500 hover:text-blue-700 mr-2"><Edit size={16} /></button>
                      <button onClick={() => handleDeleteSubCategory(sub.id)} className="text-red-500 hover:text-red-700"><Trash2 size={16} /></button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="mt-6 flex justify-end">
          <button onClick={onClose} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Close</button>
        </div>
      </div>
    </div>
  );
};


const Services: React.FC = () => {
    const { services, addService, updateService, settings, serviceCategories, setServiceCategories, serviceSubCategories, setServiceSubCategories, productCategories, setProductCategories } = useAppContext();
    const [showModal, setShowModal] = useState(false);
    const [newItem, setNewItem] = useState<NewItemFormState>(initialFormState);
    const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState<'all' | 'service' | 'product' | 'package'>('all');
    const [filterCategory, setFilterCategory] = useState('');
    const [showCategoryManagementModal, setShowCategoryManagementModal] = useState<'service' | 'product' | null>(null);

    const { defaultCurrencySymbol } = settings.generalApp;

    const handleOpenModal = (service?: Service) => {
        if (service) {
            setNewItem(service);
            setEditingServiceId(service.id);
        } else {
            setNewItem(initialFormState);
            setEditingServiceId(null);
        }
        setShowModal(true);
    };

    const handleSaveItem = () => {
        if (!newItem.name || newItem.price < 0) {
            alert('Valid Name and non-negative Price are required.');
            return;
        }
        if (newItem.type === 'product' && (newItem.stock === undefined || newItem.stock < 0)) {
            alert('A valid, non-negative stock quantity is required for products.');
            return;
        }
        if (newItem.type === 'package' && (!newItem.packageItems || newItem.packageItems.length < 2)) {
            alert('Packages must contain at least two items.');
            return;
        }
        if (newItem.type === 'service' && (newItem.defaultDurationMinutes === undefined || newItem.defaultDurationMinutes <= 0)) {
            alert('A valid positive duration in minutes is required for services.');
            return;
        }
        if (newItem.type === 'service' && newItem.commissionType && (newItem.commissionValue === undefined || newItem.commissionValue < 0)) {
          alert('A valid non-negative commission value is required.');
          return;
        }
        
        if (editingServiceId) {
            updateService(newItem as Service);
        } else {
            addService(newItem as Omit<Service, 'id'>);
        }
        setShowModal(false);
        setNewItem(initialFormState); // Reset form
        setEditingServiceId(null);
    };

    const handlePackageItemToggle = (itemId: string) => {
        setNewItem(prev => {
            const currentItems = prev.packageItems || [];
            if (currentItems.includes(itemId)) {
                return { ...prev, packageItems: currentItems.filter(id => id !== itemId) };
            } else {
                return { ...prev, packageItems: [...currentItems, itemId] };
            }
        });
    };

    const handleConsumableItemChange = (index: number, field: keyof ConsumableItem, value: any) => {
      setNewItem(prev => {
        const updatedConsumables = [...(prev.consumables || [])];
        if (updatedConsumables[index]) {
          updatedConsumables[index] = { ...updatedConsumables[index], [field]: value };
        }
        return { ...prev, consumables: updatedConsumables };
      });
    };

    const handleAddConsumable = () => {
      setNewItem(prev => ({
        ...prev,
        consumables: [...(prev.consumables || []), { productId: '', quantity: 1 }]
      }));
    };

    const handleRemoveConsumable = (index: number) => {
      setNewItem(prev => ({
        ...prev,
        consumables: (prev.consumables || []).filter((_, i) => i !== index)
      }));
    };

    const nonPackageItems = useMemo(() => services.filter(s => s.type !== 'package' && s.isActive), [services]);
    const allProducts = useMemo(() => services.filter(s => s.type === 'product' && s.isActive), [services]);

    const selectedPackageItemsTotal = newItem.packageItems?.reduce((total, id) => {
        const item = services.find(s => s.id === id);
        return total + (item?.price || 0);
    }, 0) || 0;

    const filteredServices = useMemo(() => {
        let filtered = services.filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase()));

        if (filterType !== 'all') {
            filtered = filtered.filter(s => s.type === filterType);
        }
        if (filterCategory) {
            filtered = filtered.filter(s => 
                (s.type === 'service' && s.categoryId === filterCategory) ||
                (s.type === 'product' && s.productCategoryId === filterCategory)
            );
        }

        // Sort for display
        return filtered.sort((a,b) => a.name.localeCompare(b.name));
    }, [services, searchTerm, filterType, filterCategory]);

    const getCategoryName = useCallback((categoryId: string | undefined, isProduct: boolean) => {
      if (!categoryId) return 'N/A';
      const categories = isProduct ? productCategories : serviceCategories;
      return categories.find(cat => cat.id === categoryId)?.name || 'N/A';
    }, [productCategories, serviceCategories]);

    const getSubCategoryName = useCallback((subCategoryId: string | undefined) => {
      if (!subCategoryId) return 'N/A';
      return serviceSubCategories.find(sub => sub.id === subCategoryId)?.name || 'N/A';
    }, [serviceSubCategories]);

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Services & Products</h2>
                <div className="flex space-x-2">
                    <button onClick={() => setShowCategoryManagementModal('service')} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 flex items-center space-x-2 text-sm">
                        <Layers size={18} /><span>Manage Service Categories</span>
                    </button>
                    <button onClick={() => setShowCategoryManagementModal('product')} className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 flex items-center space-x-2 text-sm">
                        <Tag size={18} /><span>Manage Product Categories</span>
                    </button>
                    <button onClick={() => handleOpenModal()} className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 flex items-center space-x-2">
                        <Plus size={20} /><span>Add New</span>
                    </button>
                </div>
            </div>
            
            <Card title="All Services & Products">
                <div className="flex flex-col sm:flex-row gap-4 mb-4">
                  <input
                    type="text"
                    placeholder="Search by name..."
                    className="w-full sm:w-1/3 p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value as typeof filterType)}
                    className="w-full sm:w-1/4 p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                  >
                    <option value="all">All Types</option>
                    <option value="service">Services</option>
                    <option value="product">Products</option>
                    <option value="package">Packages</option>
                  </select>
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="w-full sm:w-1/4 p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                  >
                    <option value="">All Categories</option>
                    {(filterType === 'all' || filterType === 'service') && (
                      <optgroup label="Service Categories">
                        {serviceCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                      </optgroup>
                    )}
                    {(filterType === 'all' || filterType === 'product') && (
                      <optgroup label="Product Categories">
                        {productCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                      </optgroup>
                    )}
                  </select>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="border-b dark:border-gray-600">
                            <tr>
                                <th className="p-2">Name</th>
                                <th className="p-2">Type</th>
                                <th className="p-2">Category</th>
                                <th className="p-2">Price</th>
                                <th className="p-2">Stock</th>
                                <th className="p-2">Status</th>
                                <th className="p-2 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredServices.length === 0 ? (
                                <tr><td colSpan={7} className="p-4 text-center text-gray-500">No items found matching your criteria.</td></tr>
                            ) : (
                                filteredServices.map(service => (
                                    <tr key={service.id} className="border-b dark:border-gray-700">
                                        <td className="p-2 flex items-center">
                                          {service.imageUrl && <img src={service.imageUrl} alt={service.name} className="w-8 h-8 rounded-full mr-2 object-cover" />}
                                          {service.name}
                                          {service.type === 'package' && <span title="Package Deal"><Package size={14} className="ml-2 text-indigo-500" /></span>}
                                        </td>
                                        <td className="p-2 capitalize">{service.type}</td>
                                        <td className="p-2">
                                          {service.type === 'service' && getCategoryName(service.categoryId, false)}
                                          {service.type === 'product' && getCategoryName(service.productCategoryId, true)}
                                          {service.type === 'package' && 'N/A'}
                                        </td>
                                        <td className="p-2">{defaultCurrencySymbol}{service.price.toFixed(2)}</td>
                                        <td className="p-2">{service.type === 'product' ? (service.stock !== undefined ? service.stock : 'N/A') : 'N/A'}</td>
                                        <td className="p-2">
                                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${service.isActive ? 'bg-green-100 text-green-800 dark:bg-green-900' : 'bg-red-100 text-red-800 dark:bg-red-900'}`}>
                                                {service.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="p-2 text-center">
                                            <button onClick={() => handleOpenModal(service)} className="text-blue-500 hover:text-blue-700 mr-2" title="Edit Item">
                                                <Edit size={20} />
                                            </button>
                                            <button onClick={() => { /* Implement delete/deactivate logic here */ alert(`Toggling status for ${service.name}`); updateService({...service, isActive: !service.isActive}) }} className={`${service.isActive ? 'text-red-500 hover:text-red-700' : 'text-green-500 hover:text-green-700'}`} title={service.isActive ? "Deactivate Item" : "Activate Item"}>
                                                {service.isActive ? <EyeOff size={20} /> : <Eye size={20} />}
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 overflow-y-auto p-4">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-2xl shadow-xl my-8">
                        <h3 className="text-xl font-bold mb-4">{editingServiceId ? 'Edit Item' : 'Add New Item'}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Item Name</label>
                                <input type="text" placeholder="Item Name" value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Type</label>
                                <select value={newItem.type} onChange={(e) => setNewItem({ ...newItem, type: e.target.value as 'service' | 'product' | 'package' })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" disabled={!!editingServiceId}>
                                    <option value="service">Service</option>
                                    <option value="product">Product</option>
                                    <option value="package">Package</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Price ({defaultCurrencySymbol})</label>
                                <input type="number" placeholder="Price" value={newItem.price || ''} onChange={(e) => setNewItem({ ...newItem, price: parseFloat(e.target.value) || 0 })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1">Tax Rate (%)</label>
                              <input type="number" placeholder="e.g., 5" value={newItem.taxRate || 0} onChange={(e) => setNewItem({ ...newItem, taxRate: parseFloat(e.target.value) || 0 })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                            </div>
                            
                            {/* Service-specific fields */}
                            {newItem.type === 'service' && (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Category</label>
                                        <select value={newItem.categoryId} onChange={(e) => setNewItem({ ...newItem, categoryId: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                                            <option value="">Select Category</option>
                                            {serviceCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Subcategory</label>
                                        <select value={newItem.subCategoryId} onChange={(e) => setNewItem({ ...newItem, subCategoryId: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" disabled={!newItem.categoryId}>
                                            <option value="">Select Subcategory</option>
                                            {serviceSubCategories.filter(sub => sub.categoryId === newItem.categoryId).map(sub => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Default Duration (minutes)</label>
                                        <input type="number" placeholder="e.g., 60" value={newItem.defaultDurationMinutes || ''} onChange={(e) => setNewItem({ ...newItem, defaultDurationMinutes: parseInt(e.target.value, 10) || 60 })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Commission Type</label>
                                        <select value={newItem.commissionType} onChange={(e) => setNewItem({ ...newItem, commissionType: e.target.value as 'percentage' | 'fixed' })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                                            <option value="percentage">Percentage</option>
                                            <option value="fixed">Fixed Amount</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Commission Value ({newItem.commissionType === 'percentage' ? '%' : defaultCurrencySymbol})</label>
                                        <input type="number" placeholder="e.g., 20" value={newItem.commissionValue !== undefined ? (newItem.commissionType === 'percentage' ? newItem.commissionValue * 100 : newItem.commissionValue) : ''} onChange={(e) => setNewItem({ ...newItem, commissionValue: (parseFloat(e.target.value) || 0) / (newItem.commissionType === 'percentage' ? 100 : 1) })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                    </div>
                                    <label className="flex items-center space-x-2">
                                        <input type="checkbox" checked={newItem.roomRequired || false} onChange={(e) => setNewItem({ ...newItem, roomRequired: e.target.checked })} className="form-checkbox h-4 w-4 text-teal-600" />
                                        <span>Room Required?</span>
                                    </label>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium mb-1">Description</label>
                                        <textarea placeholder="Detailed description of the service" value={newItem.description || ''} onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} rows={3} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                    </div>
                                    <div className="md:col-span-2">
                                      <label className="block text-sm font-medium mb-1">Consumables (Products used by this service)</label>
                                      <div className="space-y-2">
                                        {(newItem.consumables || []).map((consumable, index) => (
                                          <div key={index} className="flex space-x-2 items-center">
                                            <select
                                              value={consumable.productId}
                                              onChange={(e) => handleConsumableItemChange(index, 'productId', e.target.value)}
                                              className="flex-grow p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                            >
                                              <option value="">Select Product</option>
                                              {allProducts.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                            </select>
                                            <input
                                              type="number"
                                              placeholder="Qty"
                                              value={consumable.quantity}
                                              onChange={(e) => handleConsumableItemChange(index, 'quantity', parseInt(e.target.value, 10) || 1)}
                                              min="1"
                                              className="w-20 p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
                                            />
                                            <button onClick={() => handleRemoveConsumable(index)} className="text-red-500 hover:text-red-700"><Trash2 size={20} /></button>
                                          </div>
                                        ))}
                                        <button onClick={handleAddConsumable} className="w-full bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 p-2 rounded-lg flex items-center justify-center space-x-2 hover:bg-gray-300 dark:hover:bg-gray-600">
                                          <Plus size={18} /><span>Add Consumable</span>
                                        </button>
                                      </div>
                                    </div>
                                </>
                            )}
                             {/* Product-specific fields */}
                             {newItem.type === 'product' && (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Product Category</label>
                                        <select value={newItem.productCategoryId} onChange={(e) => setNewItem({ ...newItem, productCategoryId: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                                            <option value="">Select Category</option>
                                            {productCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Supplier</label>
                                        <input type="text" placeholder="Supplier Name" value={newItem.supplier || ''} onChange={(e) => setNewItem({ ...newItem, supplier: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Purchase Price</label>
                                        <input type="number" placeholder="Purchase Price" value={newItem.purchasePrice || ''} onChange={(e) => setNewItem({ ...newItem, purchasePrice: parseFloat(e.target.value) || 0 })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Stock Quantity</label>
                                        <input type="number" placeholder="e.g., 50" value={newItem.stock || ''} onChange={(e) => setNewItem({ ...newItem, stock: parseInt(e.target.value, 10) || 0 })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Reorder Level</label>
                                        <input type="number" placeholder="e.g., 10 (alert when stock drops below this)" value={newItem.reorderLevel || ''} onChange={(e) => setNewItem({ ...newItem, reorderLevel: parseInt(e.target.value, 10) || 0 })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Barcode Value</label>
                                        <input type="text" placeholder="Scan or enter barcode" value={newItem.barcodeValue || ''} onChange={(e) => setNewItem({ ...newItem, barcodeValue: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Unit (e.g., ml, gm, pcs)</label>
                                        <input type="text" placeholder="e.g., pcs" value={newItem.unit || ''} onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Expiry Date (Optional)</label>
                                        <input type="date" value={newItem.expiryDate || ''} onChange={(e) => setNewItem({ ...newItem, expiryDate: e.target.value || null })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                    </div>
                                </>
                            )}
                            {/* Package-specific fields */}
                            {newItem.type === 'package' && (
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 my-2">Package Items</label>
                                    <div className="max-h-40 overflow-y-auto border dark:border-gray-600 rounded-lg p-2 space-y-2">
                                        {nonPackageItems.map(s => (
                                            <label key={s.id} className="flex items-center space-x-2 p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={newItem.packageItems?.includes(s.id)}
                                                    onChange={() => handlePackageItemToggle(s.id)}
                                                    className="form-checkbox h-4 w-4 text-teal-600"
                                                />
                                                <span>{s.name} ({defaultCurrencySymbol}{s.price.toFixed(2)})</span>
                                            </label>
                                        ))}
                                    </div>
                                    <p className="text-xs text-right mt-1 text-gray-500">
                                        Individual value: {defaultCurrencySymbol}{selectedPackageItemsTotal.toFixed(2)}
                                    </p>
                                </div>
                            )}
                            {/* Common fields for all types */}
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium mb-1">Image URL (Optional)</label>
                                <input type="text" placeholder="URL for image" value={newItem.imageUrl || ''} onChange={(e) => setNewItem({ ...newItem, imageUrl: e.target.value || null })} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                                {newItem.imageUrl && <img src={newItem.imageUrl} alt="Preview" className="mt-2 h-24 object-contain mx-auto" />}
                            </div>
                            <label className="flex items-center md:col-span-2 space-x-2">
                                <input type="checkbox" checked={newItem.isActive} onChange={(e) => setNewItem({ ...newItem, isActive: e.target.checked })} className="form-checkbox h-4 w-4 text-teal-600" />
                                <span>Active</span>
                            </label>
                        </div>
                        <div className="mt-6 flex justify-end space-x-4">
                            <button onClick={() => setShowModal(false)} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Cancel</button>
                            <button onClick={handleSaveItem} className="px-4 py-2 bg-teal-600 text-white rounded-lg">Save</button>
                        </div>
                    </div>
                </div>
            )}
            {showCategoryManagementModal === 'service' && (
                <CategoryManagementModal
                    type="service"
                    onClose={() => setShowCategoryManagementModal(null)}
                    categories={serviceCategories}
                    setCategories={setServiceCategories as React.Dispatch<React.SetStateAction<ServiceCategory[] | ProductCategory[]>>}
                    subCategories={serviceSubCategories}
                    setSubCategories={setServiceSubCategories}
                />
            )}
            {showCategoryManagementModal === 'product' && (
                <CategoryManagementModal
                    type="product"
                    onClose={() => setShowCategoryManagementModal(null)}
                    categories={productCategories}
                    setCategories={setProductCategories as React.Dispatch<React.SetStateAction<ServiceCategory[] | ProductCategory[]>>}
                />
            )}
        </div>
    );
};

export default Services;