# Shoe Store frontend

React, Bootstrap and Vite storefront connected to the Java backend. Products, account details and cart contents come from HTTP requests; there is no browser-local or static data fallback. Product images and the carousel are not displayed.

## Run

Use Node >=22.12 and Java 21. Keep the frontend and backend running in separate terminals.

Backend (the supplied checkout):

```sh
cd /Users/colder/Documents/GitHub/se-backend
JAVA_HOME=$(/usr/libexec/java_home -v 21) FRONTEND_ORIGINS=http://localhost:5173 sh ./mvnw spring-boot:run
```

On other machines, replace the checkout path and select your Java 21 installation. The backend uses its own H2 database and seeds its initial shoe records. The frontend never seeds products.

Frontend:

```sh
npm install
npm run dev
```

Open **http://localhost:5173/**. Opening `index.html` directly does not run React/Vite.

The default backend is `http://localhost:8080`. To change it, copy `.env.example` to `.env.local`, set `VITE_API_BASE_URL` to the **server root**, and restart Vite. Do not append `/api`: shoes use `/shoes`, authentication/users use `/user`, and carts use `/cart`. Use `localhost` for both services so cookie sessions work, and allow the frontend origin in the backend's `FRONTEND_ORIGINS`.

## Connected behavior

- Public browse page fetches `GET /shoes`, displays name, EUR price, brand, colors, stock and an optional category when provided by the backend. Search, category/brand filters and sorting operate on those fetched records.
- Product quantities start at zero. Adding sends the shoe's backend ID and requested amount to `POST /cart/{userId}/items`. Anonymous visitors get a login link.
- Login and registration use the server, and `/user/me` verifies the cookie session. Account remains visible in navigation; private pages show a login prompt and return link when needed.
- Account details use `GET /user/{id}` plus the address fields from `/user/me`. Logout calls `/user/logout`.
- Cart contents, quantities, IDs and prices come from the backend. Plus/minus and Remove call the corresponding server endpoints. DELETE returns 204, so the client reloads the cart afterwards. Cart quantity cannot go below one in this backend; Remove deletes a row.
- Cart item selection changes the displayed subtotal for this visit. Selection is not claimed to be persisted by the backend.
- Failed reads show retry controls, not fictional products or empty carts. Failed writes require a cart refresh before another write. Duplicate writes and responses from an old account are guarded.

## Backend limitations

The actual backend source differs from the earlier Swagger snapshot. Its account POST/PUT/DELETE controller methods are placeholders, while shoe detail/create/update/delete routes are implemented under `/shoes`. The storefront uses the catalogue list for browsing and detail views. Profile editing therefore remains unavailable.

There are no order, checkout/payment, avatar, birthday, gender, or cart-color persistence endpoints. The old simulated purchase flow, example orders, local profile editor and local cart storage have been removed. Order/checkout URLs explain that those features are unavailable; they do not create orders or display invented records. Product colors are shown as available colors, with no unsupported cart-color selector.

See [backend integration details](docs/backend-api.md) for request contracts and source/Swagger differences. The API scaffold retains older Swagger wrapper methods for compatibility; having a wrapper does not mean the current backend implements that operation.

## Routes

| URL | Behavior |
| --- | --- |
| `/`, `/shoes` | Public backend shoe catalogue |
| `/login` | Login |
| `/login?mode=register` | Registration in the shared authentication form |
| `/register` | Redirect to registration mode |
| `/account` | Session-protected account details and logout |
| `/account/orders` | Session-protected order availability notice |
| `/cart` | Session-protected backend cart |
| `/checkout` | Session-protected checkout availability notice |
| `/profile`, `/profile/orders` | Legacy redirects to Account routes |

Navigation order is Browse shoes, My cart, Account, Login. There is no Login/Register tab bar.

## Structure and checks

- `src/api/`: shared JSON transport and API service wrappers.
- `src/auth/`: cookie session state, form validation and safe login destinations.
- `src/context/cartStore.js`: server-backed cart lifecycle, mutation lock and stale-response guards.
- `src/data/backend.js`: response validation, authenticated identity and price totals.
- `src/pages/`, `src/components/`: responsive pages and reusable cards/quantity controls.

```sh
npm test
npm run build
```

Unit tests use injected HTTP responses. Live integration was also checked against a temporary copy of the supplied Java backend with an isolated H2 database: product loading, registration/login/session/account, cart add/increase/decrease/remove/reload, and logout. Browser checks cover login return navigation, the real catalogue/cart, quantity persistence on reload and selected totals. No real checkout or payment is supported.
