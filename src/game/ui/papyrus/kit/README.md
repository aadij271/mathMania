# PAPYRUS - Hand-Drawn Sketchbook HTML5 UI Kit

**PAPYRUS** is a unique, premium User Interface kit designed to bring an analog, hand-drawn soul to your game projects. Perfect for survival games, cozy RPGs, puzzle games, and digital journals.

Every element is built using pure **HTML5, CSS3, and Vanilla JavaScript**. The kit features a signature "boiling lines" animation effect that makes the UI feel alive and sketched in real-time.

## ✨ Key Features
* **Boiling Lines Aesthetic:** Unique CSS-driven jitter effect for that classic hand-drawn animation feel.
* **Global Ink Control:** Change the color of all UI elements (e.g., from Black to Blue or Red ink) via a single CSS variable.
* **Zero Dependencies:** Light-weight, high-performance code with no external libraries.
* **SVG Edge Tearing:** Realistic jagged paper edges using advanced CSS clip-paths.

## 📦 What's Inside?
1. **Sketchbook Main Menu:** Interactive torn-paper navigation with ink-circle hover effects.
2. **Ink & Marker HUD:** Health, Energy, and Stamina bars with a "shaking" critical low-health state.
3. **Graph Paper Inventory:** 4x4 item grid with a "Post-it note" style details panel.
4. **Ink-Wraith Dialogue System:** "Ink-flow" typewriter effect with variable speed and punctuation pauses.
5. **Doodle Settings Menu:** Fully functional pause screen with pencil-line sliders and eraser thumbs.

## 🛠️ Customization
The kit is designed for rapid iteration. Simply edit the `:root` variables in the CSS file:

```css
:root {
    --paper-bg: #fdfaf0;     /* Change paper tint */
    --ink-color: #2c2c2c;    /* Change ink color */
    --ink-highlight: #d73a49; /* Change highlight color */
}