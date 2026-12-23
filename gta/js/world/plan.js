/* 碧苑 — master dimensions. Metres. x = east, y = up, z = south. Origin: atrium axis (x=0) on grid line B (z=0), y=0 = finished 1F floor.
   Horizontal numbers come from the official evacuation plans (docs/plan_*F_grid.png, fit error 4-6 cm). Heights marked (est) were measured from video frames. */
(function () {
  'use strict';
  const P = BY.PLAN = {};
  /* grid lines (z) : A..K ; bay 3.50 m */
  P.gz = { A: -7.55, B: 0, C: 3.5, D: 7, E: 10.5, F: 14, G: 17.5, H: 21, I: 24.5, J: 28, K: 32.24 };
  /* column / wall lines (x), symmetric */
  P.xExt = 12.05;      // exterior wall / column centre line  (+-)
  P.xCor = 6.22;       // room | corridor wall centre line    (+-)
  P.xAtr = 4.50;       // atrium column centre line           (+-)
  P.xMid = 1.50;       // intermediate columns on J and K     (+-)
  /* levels */
  P.y1 = 0; P.y2 = 3.20; P.y3 = 6.40; P.yR = 9.60;           // finished floors: plan levels +10 / +330 / +650
  P.FH = 3.20;                                                // storey height
  P.yRoad = -0.10;                                            // asphalt (plan +-0); entrance pavers are flush with y=0 (plan +10)
  P.yCourt = -0.12;                                           // atrium court floor, one low step down from the corridors (measured)
  P.yPlanter = 0.35;                                          // planter wall top (plan +45)
  P.slab = 0.15; P.beam = 0.75;                               // slab thickness; atrium spandrel beams: top = floor level, depth 0.75 incl. slab (measured 0.72-0.79 from f_137.50)
  P.yRoofBeam = 8.83; P.yParapet = 9.50;                      // underside of the top spandrel under the roof slab, top of the atrium parapet (measured)
  P.wallT = 0.15; P.wallExtT = 0.20;                          // wall thicknesses (est)
  P.wainscot = 1.45;                                          // top of the light-blue wall paint (est)
  P.ceilCor = 2.45;                                           // suspended ceiling in corridors above its floor (est)
  P.ceilLobby = 2.75;                                         // lobby hall / lounge suspended ceiling (est)
  P.rail = 1.00;                                              // gallery handrail top above its floor (measured)
  P.door = { w: 0.95, h: 2.10 };                              // dorm door incl. frame (est)
  P.doorOff = 1.75;                                           // dorm door centre: this far south of the bay's north grid line (plan: hinge ~1.3, latch ~2.2)
  /* lounge north louvre wall on grid H (est) */
  P.loungeN = { z: 20.88, x0: -4.05, x1: 3.95, sill: 0.72, head: 2.35, fasciaZ: 20.59, fasciaTop: 2.76, panels: 8 };   // measured from f_137.50 (+-0.08)
  /* roof over the lounge (corrugated deck) y (est) */
  P.yLoungeRoof = 2.76;
  /* angled stair wing: local frame.  world = A0 + u*U + v*V ; u runs SSE along the glazed SW facade, v runs ENE across the wing.  60 deg to the building axis. */
  const s30 = .5, c30 = Math.sqrt(3) / 2;
  P.wing = { x0: -0.05, z0: 33.80, U: [s30, c30], V: [c30, -s30], len: 6.13, uB: 3.31, width: 5.78, eave: 0.70, top: 12.0, levels: [0, 3.2, 6.4, 9.6], sill: .32, head: 2.86, ry: 30 };
  P.wingXZ = (u, v) => [P.wing.x0 + u * s30 + v * c30, P.wing.z0 + u * c30 - v * s30];
  /* louvre screen in front of the south facade */
  P.louvre = { z: 34.45, cols: [-13.06, -7.26, -1.46], xEnd: 0.03, beams: [3.11, 5.63, 8.02, 10.46], panelsPerBay: 5 };
  /* rooms: [number, side, north grid line index]  bays B..K */
  const L = ['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  P.rooms = [];
  for (let f = 1; f <= 3; f++) for (let i = 0; i < 9; i++) {
    const w = f * 100 + 27 - 2 * i, e = f * 100 + 28 - 2 * i, z0 = P.gz[L[i]], z1 = i < 8 ? P.gz[L[i + 1]] : P.gz.K;
    if (!(f === 1 && i === 8)) P.rooms.push({ no: f === 1 ? (i === 0 ? 125 : i === 7 ? 111 : 125 - 2 * i) : w, name: f === 1 && i === 7 ? '輔導員' : null, floor: f, side: -1, z0, z1 });
    P.rooms.push({ no: e, floor: f, side: 1, z0, z1, accessible: f === 1 && i < 2 });
  }
  /* north rooms on 2F/3F: x ranges */
  for (let f = 2; f <= 3; f++) [[29, -6.22, -3.1], [31, -3.1, 0], [32, 0, 3.1], [30, 3.1, 6.22]].forEach(r => P.rooms.push({ no: f * 100 + r[0], floor: f, side: 0, x0: r[1], x1: r[2], z0: -7.55, z1: -1.65 }));
  P.zNorthCor = -1.65;                                        // south face line of the bath / north rooms (north corridor runs z -1.65..0)
  /* north stair tower in the atrium: two flights, landing at its south end */
  P.stairN = { x0: -1.5, x1: 1.5, z0: 0, z1: 3.10, landing: 1.0 };
  /* site */
  P.site = { shed: { x0: 14.0, x1: 20.0, z0: -8, z1: 27.8 }, passE: [12.2, 14.0], passW: [-14.6, -12.2], paverZ: 36.6 };
  /* camera poses solved from the video live in docs/cams.json */
})();
