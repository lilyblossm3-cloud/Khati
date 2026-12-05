# Run the Khati prototype

This folder is the complete Round 1 application: a static React/Vite frontend with fixture data. It contains no backend, database, or AI service code. It makes no API or AI-service calls; it only loads page assets, Google Fonts, and map tiles. See the [build-window note](../docs/build-window.md).

From this directory, run `npm ci` and `npm run dev`. To reproduce the deployment, run `npm run build` and serve `dist/`. The included Vercel rewrite serves the application for each navigation route. Select Vite and set the project root to `frontend` in Vercel.

No credentials or environment variables are required. Product readings and map reports are fixtures. A submitted sample report stays pending in this browser. Fraunces and Manrope are served through Google Fonts; their licenses are in `public/licenses/fonts.txt`. OpenStreetMap contributors supply the background map tiles.
