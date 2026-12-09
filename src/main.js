// Entry point for the page: waits for the HTML to finish loading,
// then starts the Phaser game inside the #game-container element.
// All game setup lives in game/main.js.

import StartGame from './game/main';

document.addEventListener('DOMContentLoaded', () => {

    StartGame('game-container');

});