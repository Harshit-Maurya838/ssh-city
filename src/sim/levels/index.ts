import type { Level } from "../types";
import { copycat } from "./copycat";
import { keys } from "./keys";
import { login } from "./login";
import { tunnels } from "./tunnels";

/** Every playable level. Add new ones here. */
export const levels: Level[] = [login, copycat, keys, tunnels];
