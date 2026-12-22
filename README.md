# Semiconductor Band Gap Virtual Laboratory

A student-facing Next.js application for iPad Safari and desktop browsers. It runs entirely in the browser and requires no student accounts, database, Python backend, or UV–Visible instrument.

## Included
- Home page with aim, scope, principle, and stepwise experiment procedure
- Start-experiment navigation and return-to-home link
- 30 semiconductor / oxide / chalcogenide material options
- Nominal particle-size selection (5, 10, 20, 30, 40, 60, 80, 100 nm)
- Direct and indirect allowed-transition Tauc models
- Reproducible simulated spectral data, graph, linear-fit estimate, CSV export
- Three-question knowledge check and printable practical record
- Responsive, touch-friendly layout; no student login

## College logo
The header currently contains a clearly marked SRM text emblem placeholder. Replace it with the approved SRM Institute of Science and Technology, Tiruchirappalli logo supplied by the institution. Save the supplied image as `public/srmist-logo.png`, then replace the `logo-placeholder` div in `components/BandgapLab.js` with:

```jsx
<img src="/srmist-logo.png" alt="SRM Institute of Science and Technology logo" className="college-logo" />
```

Add this CSS:

```css
.college-logo { width: 76px; height: 64px; object-fit: contain; background: white; border-radius: 8px; padding: 4px; }
```

The app uses a placeholder until the correct campus-approved logo file is supplied; do not publish the placeholder as the official logo.

## Scientific limitations
This is an educational simulation, not a substitute for UV–Visible diffuse-reflectance measurements. The generated absorption coefficient is in arbitrary model units. Bulk optical-gap values are approximate teaching parameters. A simplified size correction is used only to demonstrate a trend; it is not a validated quantum-confinement calculation and should not be cited as measured or literature data. Transition type and fit interval must be justified for real materials and experimental spectra. Some materials have phase-, defect-, thickness-, or morphology-dependent optical properties. The Cd- and Pb-containing options are data-only; no chemical handling is part of this virtual practical.

## Run locally
Install Node.js 18 or later:

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Deploy to Vercel
1. Create a GitHub repository and upload all project files/folders to its root.
2. In Vercel, choose **Add New → Project** and import the GitHub repository.
3. Keep the detected Next.js framework and default build command (`next build`).
4. Click **Deploy** and share the public `*.vercel.app` URL with students.

No environment variables or login system are required.
