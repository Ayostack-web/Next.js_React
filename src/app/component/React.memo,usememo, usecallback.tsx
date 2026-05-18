"use client"
import React, { useState, useMemo, useCallback } from 'react';

// ----------------------- Types -----------------------
interface GalleryItem {
  id: number;
  name: string;
  category: 'fruit' | 'vegetable';
  price: number;
}

// ----------------------- Initial Data -----------------------
const ITEMS: GalleryItem[] = [
  { id: 1, name: 'Apple', category: 'fruit', price: 1.2 },
  { id: 2, name: 'Banana', category: 'fruit', price: 0.8 },
  { id: 3, name: 'Carrot', category: 'vegetable', price: 0.5 },
  { id: 4, name: 'Dragon Fruit', category: 'fruit', price: 3.5 },
  { id: 5, name: 'Eggplant', category: 'vegetable', price: 1.0 },
  // Add more to simulate a larger list...
];

// ----------------------- Memoized Item Component -----------------------
interface ItemCardProps {
  item: GalleryItem;
  isSelected: boolean;
  onSelect: (id: number) => void;
}

const ItemCard = React.memo<ItemCardProps>(({ item, isSelected, onSelect }) => {
  const handleClick = () => onSelect(item.id);

  return (
    <div
      onClick={handleClick}
      className={`p-4 rounded-lg border-2 cursor-pointer transition ${
        isSelected
          ? 'border-indigo-500 bg-indigo-50 shadow-md'
          : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
      }`}
    >
      <h3 className="text-lg font-semibold text-gray-800">{item.name}</h3>
      <p className="text-sm text-gray-500 capitalize">{item.category}</p>
      <p className="text-indigo-600 font-bold mt-1">${item.price.toFixed(2)}</p>
    </div>
  );
});

ItemCard.displayName = 'ItemCard';

// ----------------------- Utility: useFilteredItems custom hook -----------------------
function useFilteredItems(
  items: GalleryItem[],
  query: string,
  category: string,
  sortBy: 'name' | 'price' | null
) {
  const filtered = useMemo(() => {
    let result = items;
    if (query) {
      result = result.filter(item =>
        item.name.toLowerCase().includes(query.toLowerCase())
      );
    }
    if (category && category !== 'all') {
      result = result.filter(item => item.category === category);
    }
    return result;
  }, [items, query, category]);

  const sorted = useMemo(() => {
    if (!sortBy) return filtered;
    return [...filtered].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return a.price - b.price;
    });
  }, [filtered, sortBy]);

  return sorted;
}

// ----------------------- Main App -----------------------
const GalleryApp: React.FC = () => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'name' | 'price' | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const sortedItems = useFilteredItems(ITEMS, search, categoryFilter, sortBy);

  // Stable callback – useCallback with empty deps because we use functional update
  const toggleSelect = useCallback((id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  // Clear selection – also stable
  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  return (
    <div className="min-h-0 bg-gray-50 py-6 px-4 sm:py-8">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-lg p-4 sm:p-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-4">🛒 Product Gallery</h1>

        {/* Controls */}
        <div className="flex flex-wrap gap-4 mb-6">
          <input
            type="text"
            placeholder="Search..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 min-w-[200px] px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />

          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2 border border-gray-300 rounded-lg bg-white"
          >
            <option value="all">All Categories</option>
            <option value="fruit">Fruits</option>
            <option value="vegetable">Vegetables</option>
          </select>

          <select
            value={sortBy ?? ''}
            onChange={e => setSortBy(e.target.value as 'name' | 'price' | null || null)}
            aria-label="Sort products"
            className="px-3 py-2 border border-gray-300 rounded-lg bg-white"
          >
            <option value="">No Sorting</option>
            <option value="name">Sort by Name</option>
            <option value="price">Sort by Price</option>
          </select>

          {selectedIds.size > 0 && (
            <button
              onClick={clearSelection}
              className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition"
            >
              Clear {selectedIds.size} selected
            </button>
          )}
        </div>

        {/* Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedItems.length === 0 ? (
            <p className="text-gray-400 italic col-span-full text-center py-8">
              No items match your criteria.
            </p>
          ) : (
            sortedItems.map(item => (
              <ItemCard
                key={item.id}
                item={item}
                isSelected={selectedIds.has(item.id)}
                onSelect={toggleSelect}
              />
            ))
          )}
        </div>

        {/* Performance Info */}
        <p className="mt-6 text-xs text-gray-400">
          ⚡ Optimized: items are React.memo’d, callback is stable, filtering & sorting memoized.
        </p>
      </div>
    </div>
  );
};

export default GalleryApp;