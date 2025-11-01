import { getStateCallbacks, Room } from "colyseus.js";
import type { Collision, DrawRectOpt, GameObj } from "kaplay";
import type { MyRoomState } from "../../../server/src/rooms/schema/MyRoomState";
import { k } from "../App";

const size = 48;
const startPos = () => k.center().sub(0, 6);

// Create a polygon that approximates a circle (8 vertices for octagon)
function createCirclePolygon(radius: number, vertices: number = 8) {
  const points: any[] = [];
  for (let i = 0; i < vertices; i++) {
    const angle = (i / vertices) * Math.PI * 2;
    points.push(k.vec2(Math.cos(angle) * radius, Math.sin(angle) * radius));
  }
  return new k.Polygon(points);
}

export default (room: Room<MyRoomState>) => [
  k.pos(startPos()),
  k.anchor("center"),
  k.area({
    shape: createCirclePolygon(size / 2),
    restitution: 0.2, // bounciness
  }),
  k.body(),
  k.scale(0), // we will scale-in the puck on spawn
  k.z((k.height() - size) / 2), // starting Z is the center of Y
  "puck",
  {
    add(this: GameObj) {
      const $ = getStateCallbacks(room);
      const localPlayerId = room.sessionId;

      // listen for score updates (only register once in add())
      room.onMessage("score", async (score) => {
        // reset puck physics
        this.vel = k.vec2(0);
        // ignore player collisions until we start new round
        this.collisionIgnore.push("player");

        // add some effects
        if (score != "0:0") {
          k.shake(10);
          k.flash(k.getBackground() ?? k.WHITE, 0.25);
          k.burp();
        }

        // scale out the puck before resetting it
        await k.tween(
          this.scale,
          k.vec2(0),
          0.25,
          (v) => (this.scale = v),
          k.easings.easeOutQuad
        );
        room.send("puck", startPos());
        this.pos = startPos();

        // scale it in after round starts and restore player collisions
        k.wait(1, () => {
          this.collisionIgnore = this.collisionIgnore.filter(
            (c: string) => c != "player"
          );
          k.tween(
            this.scale,
            k.vec2(1),
            0.25,
            (v) => (this.scale = v),
            k.easings.easeOutQuad
          );
        });
      });

      // listen for win events
      room.onMessage("win", (winnerTeam: "left" | "right") => {
        k.shake(15);
        k.flash(k.getBackground() ?? k.WHITE, 0.5);
        k.burp();

        // Show win message
        const winText = k.add([
          k.text(`Team ${winnerTeam.toUpperCase()} Wins!`, { size: 48 }),
          k.pos(k.center()),
          k.anchor("center"),
          k.color(winnerTeam === "left" ? k.BLUE : k.RED),
          k.fixed(),
          k.z(99999),
        ]);

        // Auto remove after 5 seconds
        k.wait(5, () => {
          k.destroy(winText);
        });
      });

      // scale the puck in
      // delay it if joining mid-game/resetting
      k.wait(room.state.puckX || room.state.puckX ? 1.25 : 0, () =>
        k.tween(
          this.scale,
          k.vec2(1),
          0.25,
          (v) => (this.scale = v),
          k.easings.easeOutBack
        )
      );

      this.onCollide("localPlayer", (_: GameObj, col: Collision) => {
        // inform server of the hit
        room.send("puck", { ...this.pos, hit: true });
        // reset the current velocity
        this.vel = k.vec2(0);
        // simulate new hit with force by scaling the collision direction
        this.applyImpulse(col.normal.scale(col.distance).scale(100));
      });

      this.onCollide("player", (obj: GameObj) => {
        if (obj.is("localPlayer")) return;

        room.send("event", { name: "hit" });
      });

      this.onCollide("boundary", () => {
        if (room.state.lastHitBy != localPlayerId) return;

        k.shake(2);
        k.play("hit");
        room.send("event", {
          name: "hit",
          exceptLocal: true,
          data: "boundary",
        });
      });

      // reset velocity when lastHitBy changes as at this point the other player will only listen for the pos change
      $(room.state).listen("lastHitBy", (id) => {
        if (id == localPlayerId) return;
        this.vel = k.vec2(0);
      });

      // listen for hit events from other players (for sound/effects sync)
      room.onMessage("event:hit", async (target) => {
        k.play("hit");
        if (target == "boundary") k.shake(2);
      });

      this.onCollide("net", async (net: GameObj) => {
        // inform server only once, when local player registers the hit
        if (room.state.lastHitBy != localPlayerId) return;

        k.addKaboom(
          k.vec2(
            k.clamp(100, room.state.puckX, k.width() - 100),
            room.state.puckY
          ),
          { scale: 0.8 }
        );

        room.send("goal", net.team);
        room.send("puck", startPos());
      });

      // update puck depending on authority/local player
      this.onUpdate(() => {
        // when local player is authority, just report the puck pos
        if (localPlayerId == (room.state?.lastHitBy ?? localPlayerId)) {
          room.send("puck", this.pos);
          // when player isn't authority, lerp the reported pos
        } else {
          this.pos.x = k.lerp(this.pos.x, room.state.puckX, 12 * k.dt());
          this.pos.y = k.lerp(this.pos.y, room.state.puckY, 12 * k.dt());
        }

        // sync Z sorting by the Y axis
        this.z = this.pos.y;
      });
    },

    draw() {
      const side: DrawRectOpt = {
        pos: k.vec2(0, size / 4),
        anchor: "center",
        width: size,
        height: size * 0.75,
        color: k.Color.fromHex("4a3052"),
        outline: {
          width: 4,
          color: k.Color.fromHex("1f102a"),
        },
        radius: [8, 8, size, size],
      };

      // Raytracing :)
      k.drawRect({ ...side, pos: side.pos?.scale(2), opacity: 0.2 });

      k.drawRect(side);

      k.drawEllipse({
        anchor: "center",
        radiusX: size / 2,
        radiusY: size / 2 - 4,
        color: k.Color.fromHex("7b5480"),
        outline: {
          width: 4,
          color: k.Color.fromHex("1f102a"),
        },
      });
    },
  },
];
