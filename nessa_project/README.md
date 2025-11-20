# Nessa Fit — Local Admin & Accounts (Demo)

This workspace contains a small demo e-commerce front-end with a client-side admin dashboard and user account features implemented using `localStorage`.

What I added:
- `store.js` — localStorage-backed API for users, orders and reviews (demo only).
- `signup.html` / `signup.js` — create account and sign in.
- `login.html` / `login.js` — sign in.
- `account.html` / `account.js` — view user's orders and track by order number.
- `admin.html` / `admin.js` — simple admin dashboard to view orders and reviews (password-protected in-browser demo).

How to try locally:
1. Open `index.html` in your browser (double-click or use a local HTTP server).
2. Click "Sign Up" to create a demo account, or use seeded accounts:
   - admin@example.com / admin123 (admin seeded user)
   - jane@example.com / password
3. Visit `admin.html` and enter the demo admin password: `admin123` to view orders and reviews.

Notes & Security:
- This is a purely front-end demo using `localStorage`. Do not use this code in production as-is. Passwords are stored in plain text for simplicity.
- For production you need a server-side API, hashed passwords, authentication tokens, and a real database.

If you'd like, I can next:
- Wire a simple Node/Express backend to persist data properly and secure admin routes, or
- Add order-placement from the cart and an order-confirmation flow integrated with `app.js`.
