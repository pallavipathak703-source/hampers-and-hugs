# Hampers & Hugs

> *"A little hamper, a lot of hugs."*

A full-stack, responsive Indian gifting and jewellery e-commerce web application built with **React**, **Tailwind CSS**, **Node.js**, **Express.js**, and **MongoDB**.

---

## Features

- **Brand Experience & Editorial Homepage**: Minimal blush-pink, cream, burgundy, soft-gold, and white design using **Playfair Display** headings and **DM Sans** body typography, featuring the *"Little Things. Big Feelings."* hero, featured categories, jewellery edit, ready-made hampers, custom gifting studio, clearly labelled sample review slots, and Instagram preview section.
- **Product Catalogue & Pages**:
  - Home (`/`), Shop All (`/shop`), Jewellery (`/jewellery`), Gift Hampers (`/hampers`), Product Details (`/product/:slug`)
  - About Us (`/about`), Contact Us & Bulk Gifting (`/contact`), FAQ (`/faq`)
  - Shipping Policy (`/shipping-policy`), Return & Refund Policy (`/return-refund-policy`), Privacy Policy (`/privacy-policy`)
- **Build Your Own Hamper (`/build-hamper`)**: Interactive 6-step builder to pick occasion, recipient, target budget, individual jewellery/accessory items with quantity controls, gift box & ribbon, personalised greeting card message with live preview, and automatic INR (`₹`) total calculation.
- **Cart & Checkout (`/cart`, `/checkout`)**: Automatic product subtotal, packaging charges, delivery charges (`₹100` default, free above `₹1,499` — configurable in Admin), Indian mobile/PIN validation, gift message support, and India-wide delivery address collection.
- **Payments & Order Flow**:
  - **UPI QR Payment** (Paytm / PhonePe / GPay / BHIM) with copyable UPI ID, `upi://pay` mobile link, optional UTR reference capture, and manual owner verification status (`Pending` → `Verified` / `Failed`).
  - **WhatsApp Order Confirmation** with pre-filled itemised order summary.
  - **Razorpay (Test Mode)** scaffold ready for backend-verified online payments once credentials are added to `server/.env`.
- **Protected Admin Dashboard (`/admin`)**:
  - JWT-authenticated admin panel to manage products (add/edit/delete, prices, inventory, personalisation flags, photos), categories, customer orders & payment verification, customisation/bulk gifting requests, and store settings (WhatsApp number, shipping fee, packaging options).

---

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS, React Router, Lucide Icons
- **Backend**: Node.js, Express 5, Mongoose, JWT, bcryptjs
- **Database**: MongoDB
- **Integrations (optional / ready)**: Cloudinary (image storage helper), Razorpay (test mode scaffold)

---

## Project Structure

```text
hamper-and-hugs/
├── client/                  # React + Vite + Tailwind CSS storefront & admin UI
│   ├── public/images/       # Real owner product & UPI QR assets
│   └── src/
│       ├── assets/          # Editorial homepage visuals
│       ├── components/      # Reusable UI components
│       ├── context/         # Auth, Cart, and Store Config contexts
│       ├── data/            # Fallback editable catalog & policy content
│       ├── pages/           # All storefront, builder, policy & admin pages
│       └── utils/           # Currency & WhatsApp helpers
├── server/                  # Node.js + Express + MongoDB REST API
│   ├── config/              # MongoDB & Cloudinary config helpers
│   ├── controllers/         # Auth, Product, Order, Payment, Settings logic
│   ├── middleware/          # Auth & error handling middleware
│   ├── models/              # Mongoose schemas
│   ├── routes/              # API routes
│   ├── seed/                # Idempotent database seed script
│   └── .env.example         # Environment variable template (no secrets)
├── postman_collection.json  # API collection template
└── package.json             # Convenience scripts
```

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended)
- **MongoDB** (local instance or MongoDB Atlas URI)

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy the template inside `server/`:

```bash
cp server/.env.example server/.env
```

Update `server/.env` with your local/production values:

- `PORT` (default `5050`)
- `CLIENT_URL` (default `http://localhost:5174`)
- `MONGODB_URI`
- `JWT_SECRET` (use a strong random secret)
- `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
- `WHATSAPP_PHONE` (with country code, no `+` or spaces)
- Optional: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `ENABLE_RAZORPAY`, `ENABLE_COD`, `CLOUDINARY_*`

> Never commit `server/.env` or expose secret API keys in frontend code.

### 3. Seed Initial Categories, Settings & Admin Account

```bash
npm run seed
```

### 4. Run Development Servers

Start the backend API (`http://localhost:5050`):

```bash
npm run dev:server
```

In a second terminal, start the frontend (`http://localhost:5174`):

```bash
npm run dev:client
```

### 5. Production Build

```bash
npm run build:client
```

---

## Security Notes

- Admin routes are protected via JWT middleware (`protectAdmin`).
- `server/.env`, `node_modules/`, `dist/`, and local archives (`*.zip`) are ignored via `.gitignore`.
- Before public launch, configure strong `JWT_SECRET` and `ADMIN_PASSWORD` values in `server/.env` and review policy pages (`Shipping`, `Returns`, `Privacy`) with final business details.

---

## License

ISC

---

## Deployment Note

Backend API and MongoDB Atlas database connectivity verified live (2026-12-26).
