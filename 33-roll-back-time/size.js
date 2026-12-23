// Sizes of the room in meters. The old room, the new room, the window and the camera all read them here
export const ROOM = {
  W: 3.5,            // half width
  EAVE: 2.16,        // top of the wall
  APEX: 4.47,        // ridge of the roof
  ZB: -2.5,          // back wall
  ZF: 7,             // front edge, behind the camera
  ZR: .62,           // crossbeam
  Z1: -.55,          // front edge of the arched shell in the new room
};
export const WINDOW = { x: 2.0, y0: .62, y1: 2.84, column: 4, row: 3 };
export const CAMERA = { y: 1.15, z: 6.5, horizon: -.08 };   // horizon, relative to the center of the visible area
export const LENGTH = 8;                                 // length of the room in the project, m
export const FIELD = Math.round(ROOM.W * 2 * LENGTH);

export const roofY = (x, d = 0) => ROOM.APEX - d - Math.abs(x) * (ROOM.APEX - ROOM.EAVE) / ROOM.W;

// groups of objects and their places on the floor. The number is also the group number in the shader
export const GROUP = {
  carpet: 0, sofaRight: 1, sofaMiddle: 2, sofaLeft: 3, table: 4, lampRight: 5, lampLeft: 6, tree: 7, pouf: 8, chandelier: 9,
};
export const PLACE = {
  sofa: { x: 2.15, z0: -.68, z1: .38, h: .8 },
  table: { x: .22, z: 1.55, r: .68, h: .34 },
  lampRight: { x: 3.02, z: .12, r: .24, h: .6 },
  lampLeft: { x: -2.66, z: .42, r: .26, h: .6 },
  tree: { x: 2.52, z: -.62, r: .36 },
  pouf: { x: 1.36, z: 2.42, r: .46, h: .4 },
  chandelier: { x: 0, z: .3, y: 2.98, r: .86 },
  carpet: { x: .1, z: 1.5, w: 4.1, d: 2.3 },
};
