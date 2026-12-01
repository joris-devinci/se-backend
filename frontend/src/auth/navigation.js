// Accept only same-site return paths supplied by the protected-route login link.
export function postLoginDestination(from) {
  if (typeof from?.pathname !== 'string' || !from.pathname.startsWith('/')
    || from.pathname.startsWith('//') || from.pathname.includes('\\')
    || /[?#]/.test(from.pathname) || /[\u0000-\u0020\u007f]/.test(from.pathname)
    || ['/login', '/register'].includes(from.pathname)) {
    return { to: '/account', state: undefined };
  }
  return {
    to: { pathname: from.pathname, search: typeof from.search === 'string' ? from.search : '', hash: typeof from.hash === 'string' ? from.hash : '' },
    state: from.state,
  };
}
