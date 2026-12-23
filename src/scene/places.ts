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

/** The key pair over the laptop, and the padlock's place by door 22. */
export const KEY = { x: LAPTOP_X + 0.95, y: 5, z: -0.9 };
export const PADLOCK = { x: LAPTOP_X - 1.35, y: 5, z: -0.9 };
export const PADLOCK_AT_DOOR = { x: SERVER_X - 3.1, y: GROUND + 1.15, z: -0.95 };

/** Where the note is signed, and where the padlock checks it. */
export const NOTE = { x: LAPTOP_X + 0.95, y: 2.6, z: 1.6 };
export const NOTE_AT_DOOR = { x: SERVER_X - 3.1, y: GROUND + 1.6, z: -0.3 };

/** Door 8080 on the laptop, and where its small tunnel joins the big one. */
export const LAPTOP_DOOR = { x: LAPTOP_X + 1.3, z: 1.9 };
export const TUNNEL_JOIN = { x: LAPTOP_X + 3, z: 0.65 };
/** The middle of the archive's island, behind the tower. */
export const ARCHIVE_PLACE = { x: SERVER_X - 0.2, z: -6.9 };

/** Camera angle around the town in radians: normal, and how far a drag goes. */
export const TURN = { start: 0.72, min: 0.2, max: 1.15 };
