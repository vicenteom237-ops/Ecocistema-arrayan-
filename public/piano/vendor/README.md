# vendor

`anthropic.js` es el SDK oficial `@anthropic-ai/sdk` (licencia MIT) empaquetado para el navegador con esbuild.
Solo se descarga si el usuario conecta su propia clave en el Profe IA.

Regenerar:

    echo "export { default } from '@anthropic-ai/sdk';" > entry.mjs
    npx esbuild entry.mjs --bundle --format=esm --platform=browser --minify --legal-comments=eof --outfile=public/piano/vendor/anthropic.js
