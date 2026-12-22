import { startGame } from '../game/main.js';
import './config.js'; // first, so the phone settings are in place before the controls read them
import { controls } from './controls.js';

// The phone game: the shared game, driven by tilt and the fire zones in phone/controls.js.
startGame(controls);
