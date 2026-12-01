import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useAuth } from '../auth/AuthContext';
import { lineTotalCents, userIdOf } from '../data/backend';
import { createCartStore } from './cartStore';

const CartContext = createContext(null);
export function CartProvider({ children }) {
  const { user, status: authStatus } = useAuth();
  const ownerId = authStatus === 'authenticated' ? userIdOf(user) : null;
  const [store] = useState(createCartStore);
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const [deselected, setDeselected] = useState(new Set());
  useEffect(() => {
    store.setOwner(ownerId);
    setDeselected(new Set());
    if (ownerId) store.load();
    return () => store.setOwner(null);
  }, [store, ownerId]);
  // Hide an old account's data even before the owner-change effect runs.
  const current = ownerId && snapshot.ownerId === ownerId ? snapshot : null;
  const items = useMemo(() => current?.cart?.items ?? [], [current?.cart]);
  const selectedItems = items.filter(item => item.amount > 0 && !deselected.has(String(item.id)));
  const selectItem = (id, selected) => setDeselected(previous => {
    const next = new Set(previous);
    if (selected) next.delete(String(id)); else next.add(String(id));
    return next;
  });
  return <CartContext.Provider value={{
    items, selectedItems, ownerId, authStatus,
    status: current?.status ?? 'idle', error: current?.error ?? '',
    busy: current?.busy ?? false, needsRefresh: current?.needsRefresh ?? false,
    itemCount: items.reduce((sum, item) => sum + item.amount, 0),
    selectedItemCount: selectedItems.reduce((sum, item) => sum + item.amount, 0),
    selectedTotalCents: selectedItems.reduce((sum, item) => sum + lineTotalCents(item), 0),
    refresh: store.load,
    addItem: (shoeId, amount) => store.mutate('addItem', { shoeId, amount }),
    increaseItem: id => store.mutate('increaseItem', id),
    decreaseItem: id => store.mutate('decreaseItem', id),
    removeItem: id => store.mutate('removeItem', id),
    pay: () => store.mutate('pay'),
    selectItem,
    selectAll: selected => setDeselected(selected ? new Set() : new Set(items.map(item => String(item.id)))),
    isSelected: id => !deselected.has(String(id)),
  }}>{children}</CartContext.Provider>;
}
export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider.');
  return context;
}
