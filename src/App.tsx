import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreHorizontal, 
  ExternalLink, 
  Phone, 
  MessageSquare, 
  Trash2, 
  CheckCircle2, 
  XCircle,
  ChevronDown,
  Settings2,
  Grid3X3,
  ListFilter,
  Edit2,
  Calendar,
  FileText,
  Clock,
  ArrowUp,
  ArrowDown,
  ArrowUpDown
} from 'lucide-react';
import { dbService, Business, Category } from './db';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format } from 'date-fns';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<number | 'all'>('all');
  const [messagedFilter, setMessagedFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [sortConfig, setSortConfig] = useState<{ key: keyof Business | 'categoryName'; direction: 'asc' | 'desc' } | null>(null);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  
  // Form State
  const [editingId, setEditingId] = useState<number | null>(null);
  const [newBusiness, setNewBusiness] = useState<Omit<Business, 'id' | 'createdAt'>>({
    name: '',
    mapsUrl: '',
    phoneNumber: '',
    messaged: false,
    categoryId: 0,
    notes: '',
    lastCallDate: undefined,
    nextFollowUpDate: undefined
  });
  const [newCategoryName, setNewCategoryName] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [b, c] = await Promise.all([
        dbService.getAllBusinesses(),
        dbService.getAllCategories()
      ]);
      setBusinesses(b.sort((x, y) => y.createdAt - x.createdAt));
      setCategories(c);
      
      // Set default category if available
      if (c.length > 0 && newBusiness.categoryId === 0) {
        setNewBusiness(prev => ({ ...prev, categoryId: c[0].id! }));
      }
    } catch (err) {
      console.error('Failed to load data', err);
    } finally {
      setLoading(false);
    }
  }

  const filteredBusinesses = businesses.filter(b => {
    const matchesSearch = b.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          b.phoneNumber.includes(searchQuery);
    const matchesCategory = categoryFilter === 'all' || b.categoryId === categoryFilter;
    const matchesMessaged = messagedFilter === 'all' || 
                            (messagedFilter === 'yes' ? b.messaged : !b.messaged);
    
    return matchesSearch && matchesCategory && matchesMessaged;
  }).sort((a, b) => {
    if (!sortConfig) return 0;
    
    const { key, direction } = sortConfig;
    let aValue: any;
    let bValue: any;

    if (key === 'categoryName') {
      aValue = categories.find(c => c.id === a.categoryId)?.name || '';
      bValue = categories.find(c => c.id === b.categoryId)?.name || '';
    } else {
      aValue = a[key as keyof Business] ?? (typeof a[key as keyof Business] === 'number' ? 0 : '');
      bValue = b[key as keyof Business] ?? (typeof b[key as keyof Business] === 'number' ? 0 : '');
    }

    if (aValue < bValue) return direction === 'asc' ? -1 : 1;
    if (aValue > bValue) return direction === 'asc' ? 1 : -1;
    return 0;
  });

  const requestSort = (key: keyof Business | 'categoryName') => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (key: keyof Business | 'categoryName') => {
    if (!sortConfig || sortConfig.key !== key) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-30" />;
    return sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 ml-1 text-blue-600" /> : <ArrowDown className="w-3 h-3 ml-1 text-blue-600" />;
  };

  const handleAddBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingId) {
        const existing = businesses.find(b => b.id === editingId);
        if (existing) {
          await dbService.updateBusiness({
            ...existing,
            ...newBusiness,
          });
        }
      } else {
        await dbService.addBusiness({
          ...newBusiness,
          createdAt: Date.now()
        });
      }
      
      setIsAddModalOpen(false);
      setEditingId(null);
      setNewBusiness({
        name: '',
        mapsUrl: '',
        phoneNumber: '',
        messaged: false,
        categoryId: categories[0]?.id || 0,
        notes: '',
        lastCallDate: undefined,
        nextFollowUpDate: undefined
      });
      loadData();
    } catch (err: any) {
      if (err.name === 'ConstraintError') {
        setError('A business with this phone number already exists.');
      } else {
        setError('Failed to save business. Please try again.');
      }
    }
  };

  const openEditModal = (business: Business) => {
    setEditingId(business.id!);
    setNewBusiness({
      name: business.name,
      mapsUrl: business.mapsUrl,
      phoneNumber: business.phoneNumber,
      messaged: business.messaged,
      categoryId: business.categoryId,
      notes: business.notes || '',
      lastCallDate: business.lastCallDate,
      nextFollowUpDate: business.nextFollowUpDate
    });
    setIsAddModalOpen(true);
  };

  const openAddModal = () => {
    setEditingId(null);
    setNewBusiness({
      name: '',
      mapsUrl: '',
      phoneNumber: '',
      messaged: false,
      categoryId: categories[0]?.id || 0,
      notes: '',
      lastCallDate: undefined,
      nextFollowUpDate: undefined
    });
    setIsAddModalOpen(true);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      await dbService.addCategory(newCategoryName.trim());
      setNewCategoryName('');
      loadData();
    } catch (err) {
      alert('Category already exists or failed to add.');
    }
  };

  const toggleMessaged = async (business: Business) => {
    await dbService.updateBusiness({
      ...business,
      messaged: !business.messaged
    });
    loadData();
  };

  const deleteBusiness = async (id: number) => {
    if (confirm('Are you sure you want to delete this business?')) {
      await dbService.deleteBusiness(id);
      loadData();
    }
  };

  const deleteCategory = async (id: number) => {
    if (confirm('Are you sure? This will not delete businesses in this category but they will lose their category reference.')) {
      await dbService.deleteCategory(id);
      loadData();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-zinc-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-zinc-500 font-medium">Initializing ColdCall Pro...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-zinc-200 px-6 py-4 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <Grid3X3 className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-900">ColdCall Pro</h1>
            <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Business Lead Manager</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsCategoryModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors"
          >
            <Settings2 className="w-4 h-4" />
            Manage Categories
          </button>
          <button 
            onClick={openAddModal}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Business
          </button>
        </div>
      </header>

      {/* Toolbar / Filters */}
      <div className="bg-zinc-50 border-b border-zinc-200 px-6 py-3 flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-[300px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input 
            type="text" 
            placeholder="Search by name or phone..." 
            className="w-full pl-10 pr-4 py-2 bg-white border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-white border border-zinc-200 rounded-lg px-3 py-1.5">
            <Filter className="w-3.5 h-3.5 text-zinc-400" />
            <select 
              className="text-sm bg-transparent focus:outline-none cursor-pointer"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            >
              <option value="all">All Categories</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 bg-white border border-zinc-200 rounded-lg px-3 py-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-zinc-400" />
            <select 
              className="text-sm bg-transparent focus:outline-none cursor-pointer"
              value={messagedFilter}
              onChange={(e) => setMessagedFilter(e.target.value as any)}
            >
              <option value="all">All Status</option>
              <option value="yes">Messaged</option>
              <option value="no">Not Messaged</option>
            </select>
          </div>
        </div>

        <div className="text-xs font-medium text-zinc-500 ml-auto">
          Showing {filteredBusinesses.length} of {businesses.length} leads
        </div>
      </div>

      {/* Main Content - Sheet View */}
      <main className="flex-1 overflow-auto bg-white">
        <div className="min-w-max">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="sheet-header w-12 text-center">#</th>
                <th 
                  className="sheet-header min-w-[250px] cursor-pointer hover:bg-zinc-200 transition-colors"
                  onClick={() => requestSort('name')}
                >
                  <div className="flex items-center">
                    Business Name
                    {getSortIcon('name')}
                  </div>
                </th>
                <th 
                  className="sheet-header min-w-[150px] cursor-pointer hover:bg-zinc-200 transition-colors"
                  onClick={() => requestSort('categoryName')}
                >
                  <div className="flex items-center">
                    Category
                    {getSortIcon('categoryName')}
                  </div>
                </th>
                <th className="sheet-header min-w-[180px]">Phone Number</th>
                <th className="sheet-header min-w-[120px]">Status</th>
                <th 
                  className="sheet-header min-w-[150px] cursor-pointer hover:bg-zinc-200 transition-colors"
                  onClick={() => requestSort('lastCallDate')}
                >
                  <div className="flex items-center">
                    Last Call
                    {getSortIcon('lastCallDate')}
                  </div>
                </th>
                <th 
                  className="sheet-header min-w-[150px] cursor-pointer hover:bg-zinc-200 transition-colors"
                  onClick={() => requestSort('nextFollowUpDate')}
                >
                  <div className="flex items-center">
                    Next Follow-up
                    {getSortIcon('nextFollowUpDate')}
                  </div>
                </th>
                <th className="sheet-header min-w-[200px]">Notes</th>
                <th className="sheet-header min-w-[150px]">Maps</th>
                <th className="sheet-header w-32 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBusinesses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-20 text-center text-zinc-400 italic">
                    No businesses found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredBusinesses.map((b, idx) => (
                  <tr key={b.id} className="sheet-row group">
                    <td className="sheet-cell text-center text-zinc-400 font-mono text-xs">
                      {idx + 1}
                    </td>
                    <td className="sheet-cell font-medium text-zinc-900">
                      {b.name}
                    </td>
                    <td className="sheet-cell">
                      <span className="px-2 py-0.5 bg-zinc-100 text-zinc-600 rounded text-xs font-medium">
                        {categories.find(c => c.id === b.categoryId)?.name || 'Uncategorized'}
                      </span>
                    </td>
                    <td className="sheet-cell font-mono text-zinc-600">
                      <div className="flex items-center gap-2">
                        <Phone className="w-3 h-3 text-zinc-400" />
                        {b.phoneNumber}
                      </div>
                    </td>
                    <td className="sheet-cell">
                      <button 
                        onClick={() => toggleMessaged(b)}
                        className={cn(
                          "flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-colors",
                          b.messaged 
                            ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200" 
                            : "bg-amber-100 text-amber-700 hover:bg-amber-200"
                        )}
                      >
                        {b.messaged ? (
                          <><CheckCircle2 className="w-3 h-3" /> Messaged</>
                        ) : (
                          <><XCircle className="w-3 h-3" /> Pending</>
                        )}
                      </button>
                    </td>
                    <td className="sheet-cell text-xs text-zinc-500">
                      {b.lastCallDate ? (
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3 h-3" />
                          {format(b.lastCallDate, 'MMM d, yyyy')}
                        </div>
                      ) : '-'}
                    </td>
                    <td className="sheet-cell text-xs">
                      {b.nextFollowUpDate ? (
                        <div className={cn(
                          "flex items-center gap-1.5 font-medium",
                          b.nextFollowUpDate < Date.now() ? "text-red-600" : "text-blue-600"
                        )}>
                          <Calendar className="w-3 h-3" />
                          {format(b.nextFollowUpDate, 'MMM d, yyyy')}
                        </div>
                      ) : '-'}
                    </td>
                    <td className="sheet-cell">
                      <div className="flex items-center gap-1.5 text-xs text-zinc-500 max-w-[200px] truncate" title={b.notes}>
                        {b.notes ? (
                          <><FileText className="w-3 h-3 flex-shrink-0" /> {b.notes}</>
                        ) : '-'}
                      </div>
                    </td>
                    <td className="sheet-cell">
                      {b.mapsUrl ? (
                        <a 
                          href={b.mapsUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-blue-600 hover:underline text-xs font-medium"
                        >
                          <ExternalLink className="w-3 h-3" />
                          View on Maps
                        </a>
                      ) : (
                        <span className="text-zinc-300 italic text-xs">No link</span>
                      )}
                    </td>
                    <td className="sheet-cell text-center">
                      <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                        <button 
                          onClick={() => openEditModal(b)}
                          className="p-1.5 text-zinc-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                          title="Edit Lead"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => deleteBusiness(b.id!)}
                          className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded"
                          title="Delete Lead"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>

      {/* Add/Edit Business Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
              <h2 className="text-lg font-bold text-zinc-900">{editingId ? 'Edit Business Lead' : 'Add New Business'}</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="text-zinc-400 hover:text-zinc-600">
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddBusiness} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {error && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg">
                  {error}
                </div>
              )}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Business Name</label>
                <input 
                  required
                  type="text" 
                  className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                  placeholder="e.g. Acme Corp"
                  value={newBusiness.name}
                  onChange={e => setNewBusiness({...newBusiness, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Category</label>
                  <select 
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                    value={newBusiness.categoryId}
                    onChange={e => setNewBusiness({...newBusiness, categoryId: Number(e.target.value)})}
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Phone Number</label>
                  <input 
                    required
                    type="tel" 
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                    placeholder="+1 234 567 890"
                    value={newBusiness.phoneNumber}
                    onChange={e => setNewBusiness({...newBusiness, phoneNumber: e.target.value})}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Last Call Date</label>
                  <input 
                    type="date" 
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                    value={newBusiness.lastCallDate ? format(newBusiness.lastCallDate, 'yyyy-MM-dd') : ''}
                    onChange={e => setNewBusiness({...newBusiness, lastCallDate: e.target.value ? new Date(e.target.value).getTime() : undefined})}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Next Follow-up</label>
                  <input 
                    type="date" 
                    className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                    value={newBusiness.nextFollowUpDate ? format(newBusiness.nextFollowUpDate, 'yyyy-MM-dd') : ''}
                    onChange={e => setNewBusiness({...newBusiness, nextFollowUpDate: e.target.value ? new Date(e.target.value).getTime() : undefined})}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Google Maps URL</label>
                <input 
                  type="url" 
                  className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                  placeholder="https://goo.gl/maps/..."
                  value={newBusiness.mapsUrl}
                  onChange={e => setNewBusiness({...newBusiness, mapsUrl: e.target.value})}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Notes</label>
                <textarea 
                  className="w-full px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all min-h-[100px]"
                  placeholder="Add call notes, follow-up details, etc."
                  value={newBusiness.notes}
                  onChange={e => setNewBusiness({...newBusiness, notes: e.target.value})}
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input 
                  type="checkbox" 
                  id="messaged"
                  className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500"
                  checked={newBusiness.messaged}
                  onChange={e => setNewBusiness({...newBusiness, messaged: e.target.checked})}
                />
                <label htmlFor="messaged" className="text-sm text-zinc-600 font-medium cursor-pointer">Already messaged this business</label>
              </div>
              <div className="pt-4 flex gap-3 sticky bottom-0 bg-white pb-2">
                <button 
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="flex-1 px-4 py-2 border border-zinc-200 text-zinc-600 font-semibold rounded-lg hover:bg-zinc-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                >
                  {editingId ? 'Update Lead' : 'Save Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Categories Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
              <h2 className="text-lg font-bold text-zinc-900">Manage Categories</h2>
              <button onClick={() => setIsCategoryModalOpen(false)} className="text-zinc-400 hover:text-zinc-600">
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <form onSubmit={handleAddCategory} className="flex gap-2">
                <input 
                  type="text" 
                  className="flex-1 px-4 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                  placeholder="New category name..."
                  value={newCategoryName}
                  onChange={e => setNewCategoryName(e.target.value)}
                />
                <button 
                  type="submit"
                  className="px-4 py-2 bg-zinc-900 text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  Add
                </button>
              </form>

              <div className="space-y-2 max-h-[300px] overflow-auto pr-2">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Existing Categories</label>
                {categories.map(c => (
                  <div key={c.id} className="flex items-center justify-between p-3 bg-zinc-50 rounded-xl border border-zinc-100 group">
                    <span className="text-sm font-medium text-zinc-700">{c.name}</span>
                    <button 
                      onClick={() => deleteCategory(c.id!)}
                      className="p-1 text-zinc-400 hover:text-red-600 transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <button 
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="w-full px-4 py-2 bg-zinc-100 text-zinc-600 font-semibold rounded-lg hover:bg-zinc-200 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
