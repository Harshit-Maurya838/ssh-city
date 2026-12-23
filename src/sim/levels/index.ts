import type { Level } from "../types";
import { copycat } from "./copycat";
import { login } from "./login";

/** Every playable level. Add new ones here. */
export const levels: Level[] = [login, copycat];
