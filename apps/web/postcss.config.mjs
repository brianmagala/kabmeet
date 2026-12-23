// Tailwind CSS v4 runs through PostCSS in Next.js.
// Without this file, utility classes are never generated.
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};

export default config;
