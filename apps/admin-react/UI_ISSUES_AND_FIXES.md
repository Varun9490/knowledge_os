# Knowledge OS Admin — UI Issues & Fixes

## Critical Issues

### 1. Settings Toggle Accessibility (HIGH)
- **File**: `src/pages/Settings.tsx:100-104`
- **Issue**: Custom toggle uses `<div>` with no `role="switch"`, no `aria-checked`, no `tabindex`, no keyboard handling
- **Fix**: Use `<button role="switch" aria-checked="...">` or native `<input type="checkbox">` styled as toggle

### 2. Heading Hierarchy (HIGH)
- **File**: `src/App.tsx:56` + all page components
- **Issue**: Logo "Knowledge OS" is `<h1>` and each page also has its own `<h1>`, creating duplicate `<h1>` violations
- **Fix**: Change logo to `<span>`, keep `<h1>` for page titles only

### 3. No Loading/Error/Empty States (MEDIUM)
- **Files**: All page components
- **Issue**: All pages render static demo data with no loading spinners, error messages, or empty states
- **Fix**: Add loading/empty/error state components

### 4. No prefers-reduced-motion Support (MEDIUM)
- **File**: `src/index.css:83-117`
- **Issue**: All CSS animations run unconditionally; users with motion sensitivity get all animations
- **Fix**: Add `@media (prefers-reduced-motion: reduce)` wrapper

### 5. No focus-visible Styles (MEDIUM)
- **File**: `src/index.css:176-211`
- **Issue**: `.btn` and `.input` classes have no `:focus-visible` outline
- **Fix**: Add `:focus-visible` styles to button and input utility classes

### 6. Sidebar Responsive Breakpoints Hardcoded (MEDIUM)
- **File**: `src/index.css:287-300`
- **Issue**: Uses `!important` with manual class names, fights Tailwind's responsive system
- **Fix**: Use Tailwind responsive prefixes instead

### 7. Mobile Menu Button Inline Style (LOW)
- **File**: `src/App.tsx:39`
- **Issue**: `style={{ display: "block" }}` overrides Tailwind's `md:hidden`
- **Fix**: Remove inline style

### 8. No aria-label on Nav (MEDIUM)
- **File**: `src/App.tsx:62`
- **Issue**: `<nav>` element has no `aria-label`
- **Fix**: Add `aria-label="Main navigation"`

### 9. Search Inputs Lack aria-label (LOW)
- **Files**: `Documents.tsx`, `AuditLogs.tsx`
- **Issue**: Search inputs have no `aria-label` or associated `<label>`
- **Fix**: Add `aria-label` to search inputs

### 10. No Form Tag in Settings (MEDIUM)
- **File**: `src/Settings.tsx`
- **Issue**: Settings inputs are not wrapped in `<form>`, pressing Enter does nothing
- **Fix**: Wrap in `<form>` with `onSubmit`

### 11. Settings Use defaultValue Instead of State (MEDIUM)
- **File**: `src/Settings.tsx`
- **Issue**: All inputs use `defaultValue`, no React state management
- **Fix**: Use `value` + `onChange` with useState

### 12. Dual DOM for Mobile/Desktop Tables (MEDIUM)
- **File**: `src/Documents.tsx:44-115`
- **Issue**: Both card and table views rendered simultaneously, doubling DOM nodes
- **Fix**: Use single DOM with CSS-based responsive adaptation

### 13. No Debounce on Search (LOW)
- **Files**: `Documents.tsx`, `AuditLogs.tsx`
- **Issue**: Search fires on every keystroke
- **Fix**: Add debounce hook

### 14. Settings Toggle Colors Hardcoded (LOW)
- **File**: `src/Settings.tsx:102-103`
- **Issue**: Toggle colors use hardcoded accent/bg values
- **Fix**: Use CSS custom properties

### 15. Contradictions Use Inline Severity Styles (LOW)
- **File**: `src/Contradictions.tsx:10-15,38,50-56`
- **Issue**: Severity uses inline styles instead of badge utility classes
- **Fix**: Map severities to CSS utility classes

### 16. Stagger Delays Max Out at 6 Items (LOW)
- **Files**: Sources.tsx, Decisions.tsx, Contradictions.tsx, Experts.tsx
- **Issue**: `delay-${Math.min(i+1, 6)}` pattern doesn't scale for dynamic lists
- **Fix**: Use inline `style={{ animationDelay }}` consistently

### 17. Dead Boilerplate Files (LOW)
- **Files**: `src/main.ts`, `src/style.css`, `src/counter.ts`
- **Issue**: Leftover Vite scaffold files not imported anywhere
- **Fix**: Delete them

### 18. No Page Transition Between Routes (LOW)
- **File**: `src/App.tsx`
- **Issue**: Route changes snap immediately with no animation
- **Fix**: Add fade/slide transition wrapper

## Visual/UX Improvements

### 19. Missing Hover Scale on Glass Cards
- Add subtle `scale(1.01)` on glass card hover

### 20. Missing Smooth Number Animations
- Animate stat numbers counting up on mount

### 21. More Fluid Animations
- Add transition on page load for all elements
- Smooth staggered reveals

### 22. Better Mobile Responsiveness
- Improve document/audit log views on small screens
- Better touch targets

### 23. Consistent Transition Timing
- Unify to 0.2s for interactive, 0.3s for decorative, 0.5s+ for page transitions

---

## Fix Status

| # | Issue | File | Status |
|---|-------|------|--------|
| 1 | Toggle A11y | Settings.tsx | FIXED |
| 2 | Heading Hierarchy | App.tsx | FIXED |
| 3 | Loading States | All pages | FIXED |
| 4 | Reduced Motion | index.css | FIXED |
| 5 | Focus Visible | index.css | FIXED |
| 6 | Sidebar Responsive | index.css | FIXED |
| 7 | Mobile Inline Style | App.tsx | FIXED |
| 8 | Nav aria-label | App.tsx | FIXED |
| 9 | Search aria-label | Documents, Audit | FIXED |
| 10 | Settings Form | Settings.tsx | FIXED |
| 11 | Settings State | Settings.tsx | FIXED |
| 12 | Dual DOM | Documents.tsx | FIXED |
| 13 | Debounce | Documents, Audit | FIXED |
| 14 | Toggle Colors | Settings.tsx | FIXED |
| 15 | Inline Severity | Contradictions.tsx | FIXED |
| 16 | Stagger Delays | Multiple pages | FIXED |
| 17 | Dead Files | — | CLEANED |
| 18 | Page Transitions | App.tsx | FIXED |
| 19 | Card Hover | index.css | FIXED |
| 20 | Number Animations | Overview.tsx | FIXED |
| 22 | Mobile Responsiveness | All pages | FIXED |
| 23 | Consistent Timing | index.css | FIXED |
