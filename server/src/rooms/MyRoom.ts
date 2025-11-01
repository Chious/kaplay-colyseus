import { Room, Client } from "@colyseus/core";
import { MyRoomState, Player } from "./schema/MyRoomState";
import { GAME_HEIGHT, GAME_WIDTH } from "../global";

// list of avatars
const avatars = [
  "glady",
  "dino",
  "bean",
  "bag",
  "btfly",
  "bobo",
  "ghostiny",
  "ghosty",
  "mark",
];

export class MyRoom extends Room {
  maxClients = 4;
  state = new MyRoomState();

  teamPlayersCount(team: "left" | "right" = "left") {
    return [...this.state.players.values()].filter((p) => p.team == team)
      .length;
  }

  onCreate(options: any) {
    this.onMessage("move", (client, message) => {
      const player = this.state.players.get(client.sessionId);
      player.x = message.x;
      player.y = message.y;
    });

    this.onMessage("type", (client, message) => {
      //
      // handle "type" message
      //
    });
  }

  onJoin(client: Client, options: any) {
    console.log(client.sessionId, "joined!");

    const player = new Player();
    player.team = this.state.players.size % 2 ? "right" : "left";
    player.x = Math.floor(Math.random() * 400);
    player.y = Math.floor(Math.random() * 400);
    player.sessionId = client.sessionId;
    // get a random avatar for the player
    player.avatar = avatars[Math.floor(Math.random() * avatars.length)];

    this.state.players.set(client.sessionId, player);
  }

  onLeave(client: Client, consented: boolean) {
    console.log(client.sessionId, "left!");

    this.state.players.delete(client.sessionId);
  }

  onDispose() {
    console.log("room", this.roomId, "disposing...");
  }
}
