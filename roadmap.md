# Roadmap
- [x] Fix shared Neue Haas URLs for external hosting — both fonts load in the updated app and in a browser check applying corrected URLs to the external page.
- [x] External domain no longer calls the removed summary-password database fallback — confirmed in the live bundle.
- [x] Password check no longer needs runtime SUPABASE_* variables (the live failure: Vercel has neither).
- [x] Configure the Lovable totals password secret and fix hosted verification; nine password and totals checks pass.
- [ ] Live dashboard totals password on expenses.popwale.com — blocked until the owner sets SUMMARY_PIN in Vercel and deploys the updated app; authenticated live verification is unavailable for this user-managed Supabase project.
- [x] Light-only pie chart colours and five-project dashboard pagination
- [x] Auth (full name, email, password) + per-user projects
- [x] Dashboard, create/edit form, details view, financial summary
- [x] Fully clickable rounded project date/time picker
- [x] Save and synchronize account full name and email in profiles
- [x] Auto-close calendar and prevent number changes on scroll
- [x] Ten-digit phone validation, clear radio fill and white expense headers
- [x] Dashboard View buttons and financial breakdown chart on project details
- [x] Company logo, centered auth page, Google sign-in button and branded setup guide
- [ ] Live Google sign-in verification — blocked until the owner configures Google credentials and enables the Google provider in external Supabase

- [x] Two-role approval enforcement and pending verification page
- [x] Superadmin Users & Roles management and access-rule tests
- [x] Bootstrap chosen superadmin — verified and assigned tech.popwale@gmail.com

- [ ] English/Gujarati translations for all pages, forms, charts, and feedback
- [ ] Persistent language switch and Gujarati-only Poppins typography
- [ ] Bilingual mobile/desktop checks and regression tests

- [ ] Permanent user deletion with confirmation, secure account cleanup, and regression checks
