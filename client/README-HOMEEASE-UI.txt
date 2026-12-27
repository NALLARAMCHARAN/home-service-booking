HomeEase UI refresh - offline local images
==========================================

This is a frontend-only refresh based on the supplied HomeEase reference image.

Included:
- Times New Roman throughout the interface.
- Local photos in client/public/images (no external image host or web font needed).
- Homepage with Services, How It Works, About, Contact, and footer sections.
- Smooth-scroll navbar links for homepage sections.
- Category pages with matching local photos.
- Customer/provider dashboard continues to use the existing Dashboard.jsx and API calls.
- Admin dashboard, login, registration, and API helper are retained.
- Role-specific dashboard links are shown after login using the stored user role, matching the existing app approach.

Important:
- The backend is not included and was not changed.
- Dynamic services, bookings, login, admin operations, and provider jobs still require your existing backend at http://localhost:5000/api.
- Local photos work offline once this client is installed; dynamic API data still requires the backend.
- The supplied node_modules archive lacked Vite's platform-specific native optional dependency in this environment, so the production build could not be run here. Install dependencies normally on your Windows PC before testing.

Setup:
1. Back up your current client folder.
2. Copy the contents of this ZIP's client folder into your project client folder.
3. Open a terminal in client and run: npm install
4. Start with: npm run dev
5. Test login, customer booking, provider jobs, and admin operations against your existing backend.

Existing logic files intentionally retained: api.js, Dashboard.jsx, AdminDashboard.jsx, Login.jsx, Register.jsx, App.jsx routes, and existing API calls. Navbar, Home.jsx, ServiceCard.jsx, ServiceCategory.jsx, and index.css were updated for the UI.
