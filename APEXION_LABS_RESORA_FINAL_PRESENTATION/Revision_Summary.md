# Resora Pitch Deck — Revision Summary

**Team:** Apexion Labs | **Event:** 10Alytics Global Hackathon 2026 (Finance Track · UN SDG 12)  
**Final Deliverables:** `Resora_Final_Pitch_Deck.pptx` (9 slides), `Resora_Final_Pitch_Deck.pdf` (9 slides, 1.64 MB), `Resora_Product_Screenshots/` (7 clean 1440×900 captures)

---

## Key Revisions Made (Addressing Every Review Finding)

1. **Removed All Leftover Notes & Draft Artifacts:**
   - Eliminated `"TEAM TO CONFIRM"`, `"TO CONFIRM FROM THE REPOSITORY"`, `"Confirm scenario names/fields"`, dashed placeholder frames, and `"Precomputed artifact"` footers.
2. **Replaced Toy Numbers With Realistic Nigerian MSME Data:**
   - Replaced `52.57x` DSCR / `100/100` score / `1.33-month` payback with a realistic Nigerian MSME profile (**Ogun Agro-Milling Ltd**, `NGN`): **₦3.2M** monthly revenue, **₦250k/mo** efficiency savings, **10.0-month** payback, **1.71x → 1.77x** DSCR (**1.07x** Stress DSCR), and **76/100 (Strong Readiness)**.
3. **Retook Clean App-Only Screenshots on Stable URL:**
   - Captured 7 clean `1440×900` screenshots on **https://resora-app.vercel.app/** with zero browser tabs, bookmarks, or temporary `trycloudflare.com` URLs.
   - Included the missing **DSCR Analysis**, **Financing Readiness Report**, and **Reviewer Queue** screens.
4. **Fixed Slide 8 / ML Framing Mismatch:**
   - Separated deterministic rule-based firm scoring (`76/100` itemized drivers) from the country-level `RandomForestRegressor` financial inclusion model (`R² = 0.702` Group CV, `0.729` across 33 unseen countries, `0.609` temporal holdout 2022–2024), explicitly stating it provides macro context across 161 countries and **does not score individual MSMEs**.
5. **Strengthened Problem Evidence & Nigeria Focus:**
   - Added verified **World Bank Enterprise Surveys** outage statistics (`82.5%` Nigeria, `74.6%` Kenya, `73.8%` Ghana) with `04_wbes_outage_context.png` and clearly stated why lenders hesitate.
6. **Added Missing Market, Customer & Planned Business Model Slide (Slide 8):**
   - Defined primary users (MSMEs & credit analysts), target paying customers (MFIs, SME banks, clean-equipment vendors), and planned monetization (B2B SaaS / per-assessment licensing), with zero fabricated traction or revenue.
7. **Unified Branding & Condensed to 9 Crisp Slides:**
   - Standardized on **Resora** throughout, merged redundant boxes-and-arrows slides (3, 4, 5), confirmed exact tech stack (`React 18 + Vite 5` on Vercel, `FastAPI + Python 3.12 + SQLAlchemy + SQLite` on EC2, `Argon2id + HS256 JWT`, SHA-256 `audit_events`), and structured the deck for a ~2-minute pitch.

