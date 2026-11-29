import { load, applySettings, registerSW } from './common.js';
applySettings(load().settings);
registerSW();
