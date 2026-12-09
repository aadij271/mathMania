// Game configuration: canvas size (1280x720), scaling, arcade physics and the DOM layer.
// Registers every scene in the order Phaser should know about them.
// Exports StartGame(parent), which src/main.js calls to create the game.

import { Boot } from './scenes/Boot';
import { Launch } from './scenes/Launch';
import { CalculusCaverns } from './scenes/CalculusCaverns';
import { StoryMap } from './scenes/StoryMap';
import { Prologue } from './scenes/Prologue';
import LimitLabyrinth1 from './scenes/LimitLabyrinth1';
import { AUTO, Game, Scale } from 'phaser';

const config = {
    type: AUTO,
    width: 1280,
    height: 720,
    parent: 'game-container',
    // The PAPYRUS UI kit is HTML/CSS; Phaser's DOM container lays it over the canvas and scales it with the game
    dom: { createContainer: true },
    backgroundColor: '#1c1816',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 1200 }, debug: false }
    },
    scale: {
        mode: Scale.FIT,
        autoCenter: Scale.CENTER_BOTH
    },
    scene: [
        Boot,
        Launch,
        CalculusCaverns,
        StoryMap,
        Prologue,
        LimitLabyrinth1
    ]
};

const StartGame = (parent) => {

    return new Game({ ...config, parent });

}

export default StartGame;
