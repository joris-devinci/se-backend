# Current frontend requirements

The initial static prototype is superseded by the request to connect the website to the supplied Java backend.

- Fetch shoes from the backend and render reusable Bootstrap cards in a responsive grid. Show actual name, price, brand, available colors, stock and category when returned. Keep browsing public.
- Remove shoe images and the carousel. Do not use static products, order fixtures or browser-local profile/cart/order persistence as fallbacks.
- Keep search, category/brand filters, sorting and per-shoe quantity controls. Quantity starts at zero; Add to cart becomes available at one or more. Adding requires a verified login and uses the backend ID/amount.
- Use the backend registration, login, session and logout APIs. Combine registration into the Login page through a link; omit the Login/Register tab bar.
- Keep navigation in the order Browse shoes, My cart, Account, Login. Account stays visible before login. Private routes display a login prompt/link and preserve the destination for login return.
- Combine profile/account details into Account. Display the backend identity and address; do not claim unfinished account modifications have been saved.
- Load and mutate the authenticated user's backend cart. Display the actual server quantities/prices. Use increment/decrement endpoints and a separate Remove action. The supplied backend's minimum quantity is one.
- Keep item selection for the displayed selected subtotal and show pair/pairs in the cart summary. Selection is transient, not backend-persisted.
- Remove unsupported cart color edits, local avatar/birthday/gender edits, fabricated order records and simulated checkout. Show availability notices for features without backend endpoints.
- Show explicit loading, empty and failure states; provide retry/reload controls. Guard duplicate writes and stale responses after account changes. Do not automatically repeat non-idempotent cart writes.
- Keep the pages responsive and keyboard accessible. Preserve legacy profile routes as redirects.

The actual source takes precedence over the older Swagger snapshot where routes or response behavior differ. See `docs/backend-api.md` for those differences, unavailable capabilities and integration verification.
