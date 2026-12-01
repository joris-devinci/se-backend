import { cartApi } from '../api/cart.js';
import { readCart } from '../data/backend.js';

// All writes use the complete server-returned CartResponse. No optimistic/local cart.
export function createCartStore(api = cartApi) {
  let state = { ownerId: null, status: 'idle', cart: null, busy: false, error: '', needsRefresh: false };
  let generation = 0;
  let controller;
  const listeners = new Set();
  const publish = changes => {
    state = { ...state, ...changes };
    listeners.forEach(listener => listener());
  };
  function setOwner(ownerId) {
    const next = ownerId == null ? null : String(ownerId);
    if (next === state.ownerId) return;
    ++generation;
    controller?.abort();
    publish({ ownerId: next, status: 'idle', cart: null, busy: false, error: '', needsRefresh: false });
  }
  async function load() {
    if (!state.ownerId || state.busy) return;
    controller?.abort();
    controller = new AbortController();
    const current = ++generation;
    const ownerId = state.ownerId;
    publish({ status: 'loading', error: '', needsRefresh: false });
    try {
      const cart = readCart(await api.get(ownerId, { signal: controller.signal, protectedRequest: true }), ownerId);
      if (current === generation) publish({ cart, status: 'ready' });
    } catch (error) {
      if (current === generation) publish({ cart: null, status: 'error', error: error.message });
    }
  }
  async function mutate(method, ...args) {
    if (!state.ownerId || state.status !== 'ready' || state.needsRefresh) {
      return { ok: false, message: 'Load your cart before making changes.' };
    }
    if (state.busy) return { ok: false, message: 'Please wait for your cart to finish updating.' };
    const current = generation;
    const ownerId = state.ownerId;
    publish({ busy: true, error: '' });
    try {
      let response = await api[method](ownerId, ...args, { protectedRequest: true });
      if (current !== generation) return { ok: false, message: 'Your session changed. Please try again.' };
      // The checked-in CartController returns 204 for DELETE. Read the persisted
      // cart afterwards rather than treating an empty body as an empty cart.
      if ((method === 'removeItem' || method === 'pay') && response === undefined) {
        response = await api.get(ownerId, { protectedRequest: true });
      }
      const cart = readCart(response, ownerId);
      if (current !== generation) return { ok: false, message: 'Your session changed. Please try again.' };
      publish({ cart, busy: false });
      return { ok: true, message: method === 'pay' ? 'Checkout completed successfully.' : 'Your cart has been updated.' };
    } catch (error) {
      if (current === generation) publish({ busy: false, error: error.message, needsRefresh: true });
      return { ok: false, message: error.message };
    }
  }
  return { getSnapshot: () => state, subscribe: listener => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, setOwner, load, mutate };
}
