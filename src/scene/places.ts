/** Centres of the two islands, and the height of the ground. */
export const LAPTOP_X = -6.4;
export const SERVER_X = 6.4;
export const GROUND = 0.5;

/** Where the player waits, stops at door 22, and is out of sight inside. */
export const PLAYER_HOME = { x: LAPTOP_X + 1.75, z: 0.4, turn: -0.5 };
export const AT_DOOR = SERVER_X - 1.6;
export const INSIDE = SERVER_X - 0.4;

/** Centres of the badge the tower shows and the badge the laptop saved. */
export const TOWER_BADGE = { x: -0.2, y: 6.1, z: 0 };
export const SAVED_BADGE = { x: LAPTOP_X - 0.1, y: 5.1, z: -0.9 };
export const BADGE_SIZE = 2.5;

/** Camera angle around the town in radians: normal, and how far a drag goes. */
export const TURN = { start: 0.72, min: 0.2, max: 1.15 };
