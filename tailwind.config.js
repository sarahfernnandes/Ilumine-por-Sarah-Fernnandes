/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        fundo: 'rgb(var(--fundo) / <alpha-value>)',
        cartao: 'rgb(var(--cartao) / <alpha-value>)',
        texto: 'rgb(var(--texto) / <alpha-value>)',
        suave: 'rgb(var(--suave) / <alpha-value>)',
        linha: 'rgb(var(--linha) / <alpha-value>)',
        ambar: 'rgb(var(--ambar) / <alpha-value>)',
        'ambar-forte': 'rgb(var(--ambar-forte) / <alpha-value>)',
        'ambar-claro': 'rgb(var(--ambar-claro) / <alpha-value>)',
        verde: 'rgb(var(--verde) / <alpha-value>)',
        amarelo: 'rgb(var(--amarelo) / <alpha-value>)',
        vermelho: 'rgb(var(--vermelho) / <alpha-value>)',
      },
      fontFamily: {
        titulo: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
