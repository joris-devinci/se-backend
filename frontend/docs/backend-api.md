# Backend integration

## Source of truth

The frontend uses the Java backend in this repository. Shoe routes use `/shoes`, as defined in `src/main/java/com/example/demo/controllers/ShoeController.java`. `backend-openapi.json` remains the original supplied Swagger snapshot; it differs from this checkout and is retained as historical input, not regenerated or presented as the live API.

The application no longer imports static shoes/orders or reads/writes profile/cart/order localStorage. Product image URLs are not rendered. Backend errors remain errors, with retry controls and no fabricated fallback data.

## Configuration and transport

Default server root: `http://localhost:8080`. Override with `VITE_API_BASE_URL` in `.env.local` and restart Vite. `VITE_API_TIMEOUT_MS` defaults to 10000. These are public build-time values, never secrets.

Every request uses `credentials: include`, `Accept: application/json` and `cache: no-store`. JSON mutations send Content-Type. Authentication is the backend's HttpOnly `session_id` cookie; login response text is not interpreted as a token. No credentials are stored in browser storage. Optional Bearer/CSRF support remains in the generic client, but this backend's session flow does not require either header.

The backend allows its configured frontend origins with credentials. Use the same hostname (`localhost`) for both servers. Production deployment must configure the backend origin/CORS/cookie policy and a frontend SPA history fallback.

## Calls used by the pages

| UI operation | Method and path | Behavior |
| --- | --- | --- |
| Browse shoes | GET `/shoes` | Public, array of shoe response objects |
| Register | POST `/user/register` | Creates account and cart; HTTP 201 |
| Login | POST `/user/login` | Replaces session; HTTP 200 message object |
| Verify session | GET `/user/me` | Current account and address fields, or 401 |
| Read account | GET `/user/{id}` | Name/email for the verified account |
| Logout | POST `/user/logout` | Invalidates session; HTTP 204 |
| Load cart | GET `/cart/{userId}` | Full CartResponse |
| Add shoe | POST `/cart/{userId}/items` | `{shoeId, amount}`; HTTP 201 CartResponse |
| Increase quantity | PUT `/cart/{userId}/items/{cartItemId}/increase` | No body; full CartResponse |
| Decrease quantity | PUT `/cart/{userId}/items/{cartItemId}/decrease` | No body; minimum quantity one |
| Remove shoe | DELETE `/cart/{userId}/items/{cartItemId}` | HTTP 204; followed by GET cart |

`userId` comes only from the verified `/user/me` response. The inspected implementation returns `id`; the adapter also accepts a valid numeric `userId`. Missing/invalid identity blocks private API actions. The client never hardcodes a user ID or reads the user list to guess an account. Protected requests invalidate local session state on 401. Backend ownership checks remain necessary and are implemented in its interceptor.

## Actual data shapes

```js
// GET /shoes
[{ id, name, price, stock, imageUrl, brand, colors }]

// POST /user/register -- admin is always false from the registration form
{ first_name, last_name, email, postcode, house_number, password, admin: false }

// POST /user/login
{ email, password }

// GET /user/me
{ id, first_name, last_name, email, postcode, house_number }

// GET /user/{id}
{ id, name, email }

// CartResponse
{ id, userId, items: [{ id, amount, shoeId, shoeName, shoePrice }] }
```

Names, stock, brand, categories, colors and prices are read from the backend. Brand/color enums in the source are NIKE/ADIDAS/PUMA/ASICS and WHITE/BLACK/GREEN/YELLOW. Search/filter/sort runs in the client because the list route does not accept documented filter parameters. No categories or products are invented for empty responses. The store retains its EUR display convention; the backend has numeric prices with no currency metadata. Monetary totals round unit prices to cents to avoid floating-point artifacts.

## Cart consistency

`CartProvider` uses the injected-testable `createCartStore` and the real `cartApi`. It clears private data on logout/account change and ignores stale loads or mutation results from the previous account. A mutation lock prevents overlapping changes and duplicate submissions. The server response replaces the cart; the client never optimistically claims that a write succeeded.

The checked-in DELETE controller returns 204 even though its method declares a response object. After deletion, a GET reloads persisted state. The store also accepts a JSON CartResponse if a future backend follows the older Swagger behavior. Empty/malformed bodies on other mutations are rejected; invalid or wrong-owner responses cannot silently become empty carts.

If a write or its follow-up read fails, the UI shows the error and requires Refresh cart before another mutation. Non-idempotent writes are not automatically retried. This avoids repeating a write whose result may already have been committed. Selection is transient UI state for totals only; it has no persistence or checkout implication.

## Missing or unfinished backend behavior

| Feature | Actual backend status | Frontend behavior |
| --- | --- | --- |
| Profile edits | PUT `/user/{id}` returns a new empty UserResponse without saving | Read-only account details |
| User creation/deletion through CRUD | POST/DELETE `/user` controller methods are placeholders | Not exposed; registration uses the working auth route |
| User list | GET `/user` exists but interceptor rejects access | Not called by storefront |
| Shoe detail/create/update/delete | Absent from the actual ShoeController | Not called by storefront |
| Orders and payments | No controller/routes | Availability notice, no records or purchase action |
| Avatar, birthday, gender | No fields/routes | No local editor or fake saved values |
| Cart color | Cart request/response has no color/variant field | Available product colors shown read-only |
| Set cart quantity to zero | Decrease at one throws conflict | Minus disabled at one; Remove uses DELETE |
| Persist selection | No field/route | Selection only affects current UI totals |

The older Swagger contains 19 operation wrappers retained in `src/api` for compatibility. Tests against that snapshot verify their request format, not live implementation of those missing/placeholder methods. Orders/avatar/unsupported direct cart updates reject with `UNSUPPORTED_OPERATION` and do not send invented requests.

## Validation evidence

`npm test` covers HTTP transport/auth validation plus server-backed cart workflows: all five cart routes, 204 deletion + reload, mutation locking, failed-write reconciliation, malformed responses, identity isolation and stale responses after logout/account changes. Mocked unit checks are separate from live backend verification.

Live HTTP verification used an unmodified temporary copy of the supplied Java source, Java 21 and a separate H2 database under `/tmp/shoe-project-backend-check`. It verified real shoe loading, account registration, cookie login, `/user/me`, account details, all cart operations including deletion/reload, and logout. The original backend repository was not edited by this frontend integration.

The browser verifies public product rendering without images, an anonymous Account login prompt, return-to-Account after login, server cart addition, increase/decrease and quantity persistence on reload, selected totals, and an orders page with no fictional records. Orders, profile mutation and payments cannot be live-tested as completed functionality because their backend implementation is absent.
