/** @type {import('next').NextConfig} */
const nextConfig = {
  // /api/descargas lee los archivos de app/data con fs: en Vercel (serverless) hay que incluirlos en la función
  outputFileTracingIncludes: {
    "/api/descargas": ["./app/data/**/*"],
  },
};

module.exports = nextConfig;
