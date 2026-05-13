# Eyeglass SSR E-commerce

Full-stack **server-side rendered** eyeglasses e-commerce app using Express + EJS + MongoDB + JWT.

## Features

- Role-based authentication (`admin`, `customer`) with register/login/logout
- Public pages: Home, Products, Product Details, Login, Register
- Customer pages: Cart, Wishlist, Orders, Profile
- Admin pages: Dashboard, Product Management, Category Management, Order Management, User Management
- Product filtering: category, price range, brand, frame type, lens type, gender
- RESTful APIs under `/api/*` for auth, products, customer, and admin operations

## Tech Stack

- Node.js, Express.js, EJS (SSR)
- MongoDB with Mongoose
- JWT auth (cookie + bearer support)
- Multer for product image upload

## Project Structure

- `backend/config`
- `backend/controllers`
- `backend/models`
- `backend/routes`
- `backend/middleware`
- `backend/utils`
- `backend/uploads`
- `backend/views`
- `backend/public`

## Setup

1. Install dependencies
   - `npm install`
2. Create `.env` from `.env.example`
3. Start MongoDB locally
4. Run app
   - Development: `npm run dev`
   - Production: `npm start`

Server runs on `http://localhost:5000` by default.

## Notes

- To register an admin user, select role `Admin` on the register page.
- Default categories are auto-created on startup:
  - Eyeglasses
  - Sunglasses
  - Contact Lenses
