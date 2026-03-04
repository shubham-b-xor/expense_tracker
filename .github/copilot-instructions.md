# Copilot AI Agent Instructions for This Codebase

## Project Overview
- This is a React (Vite) monorepo for a procurement/order management platform.
- Uses Tailwind CSS for all styling, with custom design tokens and utility classes in `src/index.css`.
- State management is handled via React Contexts in `src/context/` and custom hooks in `src/hooks/`.
- Data is mocked in `src/data/` (products, vendors, orders) for local development.
- UI is composed of atomic components in `src/components/ui/` and feature components in `src/components/`.
- Pages are in `src/pages/`, each representing a route/view.
- Layout and navigation are in `src/layout/`.

## Key Patterns & Conventions
- **Styling:**
  - Use Tailwind utility classes or custom classes from `src/index.css`.
  - No inline styles except for dynamic values.
- **Component Structure:**
  - UI atoms: `src/components/ui/` (e.g., Button, Card, Input, Badge).
  - Feature components: `src/components/` (e.g., CartDrawer, ProductCard).
  - Compose feature components from UI atoms and context/hooks.
- **State & Data:**
  - Use React Contexts for global state (auth, cart, orders, comparison).
  - Use custom hooks for encapsulating logic (see `src/hooks/`).
  - Data flows from context/hooks to components via props.
- **Routing:**
  - All routes/pages are in `src/pages/`.
  - Use `AppLayout` and `Sidebar` for consistent navigation.
- **Testing:**
  - No explicit test framework or test files present; focus on manual and integration testing via the UI.
- **Build/Run:**
  - Install dependencies: `npm install`
  - Start dev server: `npm run dev`
  - Vite is used for fast builds and HMR.

## Integration & External Dependencies
- Uses `react-router-dom` for routing.
- Uses `react-toastify` for notifications.
- Uses `lucide-react` for icons.
- No backend/API integration; all data is local/mocked.

## Project-Specific Examples
- **Order flow:**
  - Cart → Comparison → Order creation/approval (see `src/pages/Comparison.jsx`, `src/pages/OrdersSummary.jsx`, `src/pages/Approvals.jsx`).
- **Role-based UI:**
  - UI adapts based on user role (Product Manager, Approver, Vendor) via context (`useAuth`).
- **Custom design system:**
  - Brand colors, spacing, and component variants are defined in `src/index.css` and used throughout.

## File/Directory References
- `src/components/ui/` — atomic UI elements
- `src/context/` — global state providers
- `src/pages/` — route-level views
- `src/index.css` — design tokens, custom classes, Tailwind setup
- `tailwind.config.js`, `postcss.config.js` — CSS tooling

---

**For AI agents:**
- Always follow the established folder structure and styling conventions.
- When generating new components, prefer composition from UI atoms and context/hooks.
- Reference existing files for examples of data flow, role-based UI, and custom styling.
- If unsure about a pattern, check for similar usage in `src/pages/` and `src/components/`.
