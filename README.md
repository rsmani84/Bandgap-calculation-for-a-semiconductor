# Semiconductor Band Gap Virtual Laboratory

A student-facing Next.js application designed for iPad Safari and desktop browsers. It runs entirely in the browser and does not require student accounts, a database, Python, or a spectrometer.

## Included
- Student name and roll number fields (optional)
- Material selection: ZnO, TiO2 (anatase teaching model), SnO2, CdS
- Direct and indirect allowed-transition Tauc models
- Generated, reproducible simulated spectral data
- Tauc graph with an indicated linear fitting region
- Estimated Eg, model reference value, CSV export
- Three-question knowledge check
- Print / Save as PDF practical record
- Responsive layout for iPad and phones

## Important scientific limitation
This is an educational simulation, not a substitute for UV-Visible diffuse-reflectance measurements. The absorption coefficient is in arbitrary model units. The reference band gaps are teaching-model parameters and should not be presented as measured results. Transition type and fit region must be justified for real materials and experimental spectra. The CdS option is data-only; no chemical handling is part of this virtual practical.

## Run locally
Install Node.js 18 or later, then:

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Deploy to Vercel
1. Create a GitHub repository, e.g. `semiconductor-bandgap-lab`.
2. Upload all files and folders in this project to the repository root.
3. Sign in to Vercel and choose **Add New → Project**.
4. Import the GitHub repository.
5. Framework preset: Next.js (Vercel should detect it automatically).
6. Build command: `next build` (default).
7. Click **Deploy**.
8. Share the public `*.vercel.app` URL with students. No environment variables are required.

## iPad use
Students open the Vercel URL in Safari. They can optionally use Share → Add to Home Screen. The app does not request Gmail sign-in or other personal information.
