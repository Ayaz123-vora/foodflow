# FoodFlow — Food Delivery & Restaurant Management Platform

FoodFlow is a full-stack **MERN** (MongoDB, Express.js, React, Node.js) web application built for discovering local restaurants, ordering customizable dishes, managing restaurant kitchens, and overseeing platform-wide operations through role-based dashboards.

---

## Business Problem

Local restaurants and customers often struggle with fragmented ordering workflows—restaurants lack simple tools to update menu availability and track order preparation stages, while customers need transparent pricing, reliable delivery updates, and clear multi-restaurant cart rules. FoodFlow unifies all three stakeholders (**Customer**, **Restaurant Partner**, and **Platform Admin**) on a single platform with strict server-side authorization and authoritative price validation.

---

## Key Features

### Customer Experience
- **Dynamic Homepage**: Delivery city switcher, search bar, database-driven food categories, active promo coupons, featured restaurants, and popular dishes.
- **Restaurant Discovery**: Debounced search (matching restaurant name, cuisine, city, or dish name), multi-criteria filtering (cuisine, rating, delivery fee, delivery time, open now, favorites), sorting (`Top Rated`, `Fastest Delivery`, `Lowest Delivery Fee`, `Newest`), and server-side pagination.
- **Interactive Menu & Customizations**: Category-grouped menus with Veg/Non-Veg/Vegan indicators, spice levels, availability states, and dish customization options (e.g., pizza size, extra toppings).
- **Single-Restaurant Cart Rule**: Global React `CartContext` prevents mixing items from different restaurants and prompts the user with *Keep Current Cart*, *Clear Cart & Add New Item*, or *Cancel*.
- **Checkout & Simulated Payments**: Delivery address validation, promo code validation, Cash on Delivery / Demo Card / Test Payment, and authoritative backend price calculation.
- **Live Order Tracking & History**: 6-step visual order stepper (`Placed -> Confirmed -> Preparing -> Ready -> Out for Delivery -> Delivered`), order cancellation (before preparation), verified **Reorder** (checking current availability and prices), and **Delivered Order Reviews**.
- **Saved Favorites**: Bookmark favorite restaurants directly on your profile.

### Restaurant Partner Portal (`/restaurant/*`)
- **Kitchen Dashboard**: Today's orders, pending/preparing/completed counts, total sales, average order value, 7-day daily sales breakdown, and top-selling dishes via MongoDB aggregations.
- **Profile Management**: Update restaurant info, cuisines, delivery fee, minimum order, operating hours, and open/closed status.
- **Menu CRUD**: Add, edit, delete food items, update pricing, and toggle availability in one click.
- **Order Workflow**: View only orders belonging to your own restaurant and advance orders through valid status transitions.

### Admin Control Center (`/admin/*`)
- **Platform Analytics**: Live totals for customers, active/total restaurants, food items, today's & total orders, total sales, order status distribution, top restaurants, top food items, and daily performance.
- **Restaurant & User Moderation**: Search, filter, inspect details, and activate/deactivate restaurants or user accounts.
- **Platform Order Monitoring**: Filter orders by restaurant, customer name/email, order status, payment status, and date range.
- **Catalog & Coupon Management**: Create or delete food categories and discount promo codes.

---

## User Roles & Permissions

| Feature | Customer | Restaurant | Admin |
| :--- | :---: | :---: | :---: |
| Browse restaurants & menus | Yes | Yes | Yes |
| Place orders & manage cart | Yes | No | Optional |
| View own orders & submit reviews | Yes | No | Yes |
| Manage own restaurant & menu | No | Yes | Yes |
| View & update own restaurant orders | No | Yes | Yes |
| Manage all restaurants, users & catalog | No | No | Yes |
| View platform-wide statistics | No | Own only | Yes |

---

## Technology Stack

- **Frontend**: React 18, React Router v6, Context API, Axios, CSS3 (Responsive Grid/Flexbox), React Icons, Vite
- **Backend**: Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, CORS, Morgan
- **Database**: MongoDB + Mongoose ODM (references, `populate()`, indexes, aggregation pipelines)

---

## Application Architecture & Folder Structure

```text
foodflow/
├── client/
│   ├── src/
│   │   ├── components/     # Reusable cards, modals, cart drawer, stepper, pagination
│   │   ├── context/        # AuthContext, CartContext, ToastContext
│   │   ├── hooks/          # useDebounce
│   │   ├── layouts/        # MainLayout, RestaurantLayout, AdminLayout
│   │   ├── pages/          # Customer, Restaurant, and Admin pages
│   │   ├── services/       # Configured Axios instance with JWT interceptor
│   │   ├── utils/          # Currency/date formatters and image fallbacks
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── server/
│   ├── config/             # MongoDB connection
│   ├── controllers/        # Route business logic
│   ├── middleware/         # JWT auth, role checks, centralized error handler
│   ├── models/             # User, Restaurant, Category, FoodItem, Order, Review, Coupon
│   ├── routes/             # Express resource routers
│   ├── services/           # Order status transition & coupon helpers
│   ├── utils/              # AppError, seed.js, verifyApi.js
│   ├── app.js
│   ├── server.js
│   └── package.json
└── README.md
```

---

## Database Design & Relationships

- **Users (`users`)**: Stores customers, restaurant owners, and admins. Unique index on `email`, hashed `password` (`select: false`), `favorites` referencing `Restaurant`.
- **Restaurants (`restaurants`)**: References `owner` (`User`), indexed on `owner`, `city`, `cuisineTypes`, `isActive`, plus text index for search.
- **Categories (`categories`)**: Food categories (`Starters`, `Main Course`, `Pizza`, `Burgers`, `Biryani`, `Chinese`, `Desserts`, `Beverages`).
- **Food Items (`fooditems`)**: References `restaurant` and `category`, indexed on both, plus optional `customizations` groups.
- **Orders (`orders`)**: References `customer` (`User`) and `restaurant` (`Restaurant`), snapshots item name/price/customizations at purchase time so order history remains accurate if menus change later.
- **Reviews (`reviews`)**: References `customer`, `restaurant`, and `order` (unique index on `order` so one review per delivered order).
- **Coupons (`coupons`)**: Platform-wide or restaurant-specific promo codes with percentage/flat rules and minimum order checks.

---

## REST API Endpoints

### Auth (`/api/auth`)
- `POST /api/auth/register` — Register customer or restaurant partner
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Fetch logged-in user profile (Protected)
- `PATCH /api/auth/profile` — Update name, phone, address (Protected)
- `PATCH /api/auth/favorites/:restaurantId` — Toggle favorite restaurant (Protected)

### Restaurants (`/api/restaurants`)
- `GET /api/restaurants` — Search, filter, sort, and paginate active restaurants
- `GET /api/restaurants/my` — Get logged-in restaurant owner's restaurant
- `GET /api/restaurants/admin/all` — Admin listing including inactive restaurants
- `GET /api/restaurants/:id` — Restaurant details
- `GET /api/restaurants/:id/reviews` — Reviews for a restaurant
- `POST /api/restaurants` — Create restaurant profile (Restaurant/Admin)
- `PATCH /api/restaurants/:id` — Update own restaurant (Ownership enforced)
- `PATCH /api/restaurants/:id/status` — Activate/deactivate restaurant (Admin)

### Foods & Categories (`/api/foods`, `/api/categories`)
- `GET /api/categories` / `POST /api/categories` / `DELETE /api/categories/:id`
- `GET /api/foods` — Search & filter by restaurant, category, price range, veg/vegan, availability
- `POST /api/foods` / `PATCH /api/foods/:id` / `DELETE /api/foods/:id` — Strict restaurant ownership enforced

### Orders (`/api/orders`)
- `POST /api/orders` — Create order (validates restaurant active/open, item availability, DB prices, customizations, minimum order, and coupon)
- `GET /api/orders/my` — Customer order history
- `GET /api/orders/restaurant` — Restaurant's own orders
- `GET /api/orders/admin` — Platform-wide orders with multi-filters (Admin)
- `GET /api/orders/:id` — Order detail (Customer owner, Restaurant owner, or Admin only)
- `POST /api/orders/:id/reorder` — Validates restaurant & current item availability/prices
- `PATCH /api/orders/:id/status` — Enforces state machine (`Placed -> Confirmed -> Preparing -> Ready -> Out for Delivery -> Delivered`)
- `PATCH /api/orders/:id/cancel` — Customers can cancel only in `Placed` or `Confirmed`

### Reviews, Coupons & Dashboards
- `POST /api/reviews`, `PATCH /api/reviews/:id`, `DELETE /api/reviews/:id`
- `GET /api/coupons/active`, `POST /api/coupons/validate`, `POST /api/coupons`
- `GET /api/dashboard/restaurant` — MongoDB aggregation analytics for own restaurant
- `GET /api/dashboard/admin` — MongoDB aggregation analytics for entire platform

---

## Setup & Installation

### Prerequisites
- Node.js v18+
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or MongoDB Atlas URI)

### 1. Environment Variables
Create `server/.env` (see `server/.env.example`):
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/foodflow
JWT_SECRET=your_secure_jwt_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```
Create `client/.env` (see `client/.env.example`):
```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Install Dependencies & Seed Database
```bash
# Backend
cd server
npm install
npm run seed

# Frontend
cd ../client
npm install
```

### 3. Run Development Servers
```bash
# Terminal 1 (Backend on port 5000)
cd server
npm run dev

# Terminal 2 (Frontend on port 5173)
cd client
npm run dev
```

### Demo Credentials (Seeded)
- **Customer**: `customer1@foodflow.in` / `Customer@123`
- **Restaurant Owner**: `owner1@foodflow.in` / `Restaurant@123`
- **Admin**: `admin@foodflow.in` / `Admin@123`

*(Quick-fill buttons are also available on the `/login` page.)*

### 4. Testing
Run the automated API, business-logic, and security verification suite:
```bash
cd server
node utils/verifyApi.js
```
You can also import `server/foodflow-postman-collection.json` into Postman.

---

## Known Limitations & Future Improvements
- Payment processing uses simulated methods (`Cash on Delivery`, `Demo Card`, `Test Payment`) rather than a live Razorpay/Stripe webhook integration.
- Order tracking uses manual status transitions by the restaurant rather than live WebSocket/GPS rider coordinates.
- Future improvements: Socket.IO real-time order notifications, dedicated Delivery Partner portal, and image uploads to Cloudinary/S3.

---

## Project Reflection

1. **Most difficult part**: Enforcing multi-role ownership and business rules cleanly across both frontend state and backend validation—especially server-side price recalculation with food customizations and coupons.
2. **Managing multiple roles**: JWT tokens carry user ID and role; `protect` + `authorize(...roles)` middleware protects backend routes, while `ProtectedRoute` and role-specific layouts (`MainLayout`, `RestaurantLayout`, `AdminLayout`) separate UI navigation.
3. **Restaurant ownership**: Every restaurant query/mutation checks `restaurant.owner.toString() === req.user._id.toString()` on the backend, and `/api/orders/restaurant` derives the restaurant directly from the authenticated owner ID.
4. **Preventing multiple restaurants in cart**: `CartContext` tracks `cartState.restaurant._id`; adding a dish from a different restaurant pauses the action in `pendingConflict` and opens `CartConflictModal` with *Keep Current Cart*, *Clear Cart & Add New Item*, or *Cancel*.
5. **Order price validation**: `createOrder` ignores client-supplied item prices and looks up authoritative prices and customization `extraPrice` values directly from MongoDB before validating `minimumOrder`, `Coupon`, and `deliveryFee`.
6. **Order status transitions**: `ALLOWED_TRANSITIONS` in `server/services/orderService.js` enforces forward-only workflow progression and rejects invalid jumps (such as `Delivered -> Preparing`) with HTTP 400.
7. **Sales & analytics with MongoDB aggregation**: Used `$match`, `$unwind`, `$group`, `$lookup`, and `$dateToString` pipelines in `dashboardController.js` for daily sales, top restaurants, top food items, and status distributions.
8. **Additional features built**: Promo Coupon system (`Coupon` model + validation + admin management), Restaurant Favorites (`User.favorites`), Food Customization options (sizes & toppings priced on backend), and validated Reorder workflow.
