import { k } from "../App";

import playground from "../objs/playground";
import player from "../objs/player";
import { getStateCallbacks, Room } from "colyseus.js";
import type {
  MyRoomState,
  Player,
} from "../../../server/src/rooms/schema/MyRoomState";
import puck from "../objs/puck";
import score from "../objs/score";

export function createLobbyScene() {
  k.scene("lobby", (room: Room<MyRoomState>) => {
    k.add(playground());
    k.add(puck(room));
    k.add(score(room));

    const $ = getStateCallbacks(room);

    // keep track of player sprites
    const spritesBySessionId: Record<string, any> = {};

    // listen when a player is added on server state
    $(room.state).players.onAdd(async (player, sessionId) => {
      spritesBySessionId[sessionId] = await createPlayer(room, player);
    });

    // listen when a player is removed from server state
    $(room.state).players.onRemove((player, sessionId) => {
      k.destroy(spritesBySessionId[sessionId]);
    });

    k.onClick(() => {
      k.setCursorLocked(true);
    });
  });
}

async function createPlayer(room: Room<MyRoomState>, playerState: Player) {
  await k.loadSprite(playerState.avatar, `assets/${playerState.avatar}.png`);
  await k.getSprite(playerState.avatar);
  return k.add(player(room, playerState));
}
