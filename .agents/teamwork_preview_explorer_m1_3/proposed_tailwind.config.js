/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      aspectRatio: {
        // Why 4:5 aspect ratio: This is the standard Instagram vertical portrait layout and is recommended 
        // for LinkedIn swipeable PDF carousel decks (optimizing visual real estate on mobile devices).
        'slide': '4 / 5',
      },
    },
  },
  plugins: [],
}
