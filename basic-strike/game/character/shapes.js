/* BASIC-STRIKE · Karakter: şekil üretici
   Gövde ve elleri oluşturan yuvarlak parçalar (boru, yastık, pahlı kutu, kapsül).
   Bütün parçalar tek modelde birleşir; her nokta bağlı olduğu kemiği bilir. */
'use strict';

// malzeme sırası: 0 kumaş, 1 dokuma teçhizat, 2 düz (deri, kauçuk, plastik), 3 cam
function ShapeBuilder() {
  this.pos = []; this.nor = []; this.uv = []; this.col = [];
  this.si = []; this.sw = []; this.idx = [[], [], [], []];
  this.mirror = false;       // true: x ekseninde aynalar (sol el / sol kol)
}
ShapeBuilder.prototype.vert = function (x, y, z, nx, ny, nz, u, v, c, ao, w) {
  if (this.mirror) { x = -x; nx = -nx; }
  this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.uv.push(u, v);
  this.col.push(c.r * ao, c.g * ao, c.b * ao);
  if (typeof w === 'number') { this.si.push(w, 0, 0, 0); this.sw.push(1, 0, 0, 0); }
  else { this.si.push(w[0], w[1], 0, 0); this.sw.push(1 - w[2], w[2], 0, 0); }
  return this.pos.length / 3 - 1;
};
ShapeBuilder.prototype.tri = function (m, a, b, c) {
  if (this.mirror) this.idx[m].push(a, c, b); else this.idx[m].push(a, b, c);
};

var _shC = {};
function shapeColor(hex) {        // renkler ekranda göründüğü gibi yazılır (sRGB)
  if (!_shC[hex]) _shC[hex] = new THREE.Color(hex).convertSRGBToLinear();
  return _shC[hex];
}
function shapePow(c, k) { return c < 0 ? -Math.pow(-c, k) : Math.pow(c, k); }

/* boru: halkalar boyunca uzanan yumuşak gövde.
   halka: { c:[x,y,z], r:[yan, arka, ön], e: köşelilik (2 yuvarlak, 4 kutuya yakın), w: kemik ya da [k1,k2,oran], ao } */
ShapeBuilder.prototype.tube = function (rings, mat, hex, o) {
  o = o || {};
  var seg = o.seg || 12, U = o.u || [1, 0, 0], V = o.v || [0, 0, 1], uvs = o.uv || 2, color = shapeColor(hex);
  var n = rings.length, P = [], i, j, k, len = 0, base = this.pos.length / 3;
  for (i = 0; i < n; i++) {
    var R = rings[i], row = [], ex = 2 / (R.e || o.e || 2);
    for (j = 0; j < seg; j++) {
      var a = j / seg * Math.PI * 2, C = shapePow(Math.cos(a), ex), S = shapePow(Math.sin(a), ex);
      var ru = R.r[0], rv = S > 0 ? R.r[1] : (R.r[2] !== undefined ? R.r[2] : R.r[1]);
      row.push([R.c[0] + U[0] * ru * C + V[0] * rv * S, R.c[1] + U[1] * ru * C + V[1] * rv * S, R.c[2] + U[2] * ru * C + V[2] * rv * S]);
    }
    P.push(row);
  }
  for (i = 0; i < n; i++) {
    var ring = rings[i], cc = ring.c;
    if (i) len += Math.sqrt(Math.pow(cc[0] - rings[i - 1].c[0], 2) + Math.pow(cc[1] - rings[i - 1].c[1], 2) + Math.pow(cc[2] - rings[i - 1].c[2], 2));
    for (j = 0; j <= seg; j++) {
      var q = P[i][j % seg], qa = P[i][(j + 1) % seg], qb = P[i][(j + seg - 1) % seg];
      var pa = P[Math.min(n - 1, i + 1)][j % seg], pb = P[Math.max(0, i - 1)][j % seg];
      var d1x = qa[0] - qb[0], d1y = qa[1] - qb[1], d1z = qa[2] - qb[2];
      var d2x = pa[0] - pb[0], d2y = pa[1] - pb[1], d2z = pa[2] - pb[2];
      var nx = d1y * d2z - d1z * d2y, ny = d1z * d2x - d1x * d2z, nz = d1x * d2y - d1y * d2x;
      var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      var ox = q[0] - cc[0], oy = q[1] - cc[1], oz = q[2] - cc[2];
      var sg = nx * ox + ny * oy + nz * oz < 0 ? -1 : 1;
      this.vert(q[0], q[1], q[2], sg * nx / l, sg * ny / l, sg * nz / l,
        j / seg * (o.girth || 0.4) * uvs, len * uvs, color, ring.ao || 1, ring.w !== undefined ? ring.w : (o.w || 0));
    }
  }
  // yüzlerin yönü: ilk şeridin normali dışa baksın
  var A = P[0][0], B = P[0][1], D = P[1][0], m = 0;
  for (k = 0; k < 3; k++) m += (P[1][0][k] + P[0][1][k]) / 2;
  var e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
  var ax = [rings[n - 1].c[0] - rings[0].c[0], rings[n - 1].c[1] - rings[0].c[1], rings[n - 1].c[2] - rings[0].c[2]];
  var uvx = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]];
  var flip = ax[0] * uvx[0] + ax[1] * uvx[1] + ax[2] * uvx[2] > 0;
  for (i = 0; i < n - 1; i++) for (j = 0; j < seg; j++) {
    var v0 = base + i * (seg + 1) + j, v1 = v0 + 1, v2 = v0 + seg + 1, v3 = v2 + 1;
    if (flip) { this.tri(mat, v0, v1, v2); this.tri(mat, v1, v3, v2); }
    else { this.tri(mat, v0, v2, v1); this.tri(mat, v1, v2, v3); }
  }
  return this;
};

var _shE = new THREE.Euler(), _shM = new THREE.Matrix4(), _shV = new THREE.Vector3(), _shN = new THREE.Vector3();
function shapeFrame(o) { _shE.set(o.rx || 0, o.ry || 0, o.rz || 0); _shM.makeRotationFromEuler(_shE); }

// yastık: köşeleri yuvarlak, ortası dolgun parça. e: 1 küre, 0.3 kutuya yakın
ShapeBuilder.prototype.blob = function (x, y, z, w, h, d, e, mat, hex, bone, o) {
  o = o || {};
  var su = o.su || 12, sv = o.sv || 7, color = shapeColor(hex), base = this.pos.length / 3, uvs = o.uv || 2;
  shapeFrame(o);
  for (var i = 0; i <= sv; i++) {
    var f = -Math.PI / 2 + i / sv * Math.PI, cf = shapePow(Math.max(0, Math.cos(f)), e), sf = shapePow(Math.sin(f), e);
    var cn = shapePow(Math.max(0, Math.cos(f)), 2 - e), sn = shapePow(Math.sin(f), 2 - e);
    for (var j = 0; j <= su; j++) {
      var a = j / su * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      _shV.set(w / 2 * cf * shapePow(ca, e), h / 2 * sf, d / 2 * cf * shapePow(sa, e));
      _shN.set(cn * shapePow(ca, 2 - e) / w, sn / h, cn * shapePow(sa, 2 - e) / d).normalize();
      var u = j / su * (w + d) * 2 * uvs, v = i / sv * h * uvs;
      _shV.applyMatrix4(_shM); _shN.applyMatrix4(_shM);
      this.vert(x + _shV.x, y + _shV.y, z + _shV.z, _shN.x, _shN.y, _shN.z, u, v, color, o.ao || 1, bone);
    }
  }
  for (i = 0; i < sv; i++) for (j = 0; j < su; j++) {
    var v0 = base + i * (su + 1) + j, v2 = v0 + su + 1;
    this.tri(mat, v0, v2, v0 + 1); this.tri(mat, v0 + 1, v2, v2 + 1);
  }
  return this;
};

// pahlı kutu: kenarları kırık, az üçgenli kutu (cep, plaka, ray, taban)
ShapeBuilder.prototype.box = function (x, y, z, w, h, d, mat, hex, bone, o) {
  o = o || {};
  var b = Math.min(o.b !== undefined ? o.b : 0.012, w / 2.2, h / 2.2, d / 2.2), H = [w / 2, h / 2, d / 2];
  var color = shapeColor(hex), base = this.pos.length / 3, self = this, uvs = o.uv || 2, i;
  shapeFrame(o);
  // her köşede 3 nokta: her biri bir yüze ait
  for (i = 0; i < 8; i++) {
    var s = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1];
    for (var a = 0; a < 3; a++) {
      var p = [s[0] * (H[0] - b), s[1] * (H[1] - b), s[2] * (H[2] - b)], n = [0, 0, 0];
      p[a] = s[a] * H[a]; n[a] = s[a];
      if (o.taper && s[1] > 0) { p[0] *= o.taper; p[2] *= o.taper; }
      _shV.set(p[0], p[1], p[2]).applyMatrix4(_shM); _shN.set(n[0], n[1], n[2]).applyMatrix4(_shM);
      var uu = a === 0 ? p[2] : p[0], vv = a === 1 ? p[2] : p[1];
      this.vert(x + _shV.x, y + _shV.y, z + _shV.z, _shN.x, _shN.y, _shN.z, uu * uvs + 0.5, vv * uvs + 0.5, color, o.ao || 1, bone);
    }
  }
  function id(ix, iy, iz, ax) { return base + ((ix ? 1 : 0) + (iy ? 2 : 0) + (iz ? 4 : 0)) * 3 + ax; }
  function quad(q, sign) {
    if (sign > 0) { self.tri(mat, q[0], q[1], q[2]); self.tri(mat, q[0], q[2], q[3]); }
    else { self.tri(mat, q[0], q[2], q[1]); self.tri(mat, q[0], q[3], q[2]); }
  }
  for (var s1 = 0; s1 < 2; s1++) {
    var g = s1 ? 1 : -1;
    quad([id(s1, 0, 0, 0), id(s1, 1, 0, 0), id(s1, 1, 1, 0), id(s1, 0, 1, 0)], g);
    quad([id(0, s1, 0, 1), id(0, s1, 1, 1), id(1, s1, 1, 1), id(1, s1, 0, 1)], g);
    quad([id(0, 0, s1, 2), id(1, 0, s1, 2), id(1, 1, s1, 2), id(0, 1, s1, 2)], g);
    for (var s2 = 0; s2 < 2; s2++) {
      var g2 = g * (s2 ? 1 : -1);
      quad([id(s1, s2, 0, 0), id(s1, s2, 0, 1), id(s1, s2, 1, 1), id(s1, s2, 1, 0)], g2);
      quad([id(s1, 0, s2, 2), id(s1, 0, s2, 0), id(s1, 1, s2, 0), id(s1, 1, s2, 2)], g2);
      quad([id(0, s1, s2, 1), id(0, s1, s2, 2), id(1, s1, s2, 2), id(1, s1, s2, 1)], g2);
      for (var s3 = 0; s3 < 2; s3++) {
        var g3 = g2 * (s3 ? 1 : -1), t0 = id(s1, s2, s3, 0), t1 = id(s1, s2, s3, 1), t2 = id(s1, s2, s3, 2);
        if (g3 > 0) this.tri(mat, t0, t1, t2); else this.tri(mat, t0, t2, t1);
      }
    }
  }
  return this;
};

// kapsül: iki nokta arası yuvarlak çubuk (parmak, kayış, anten)
ShapeBuilder.prototype.capsule = function (p0, p1, r0, r1, mat, hex, bone, o) {
  o = o || {};
  var ax = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  var L = Math.sqrt(ax[0] * ax[0] + ax[1] * ax[1] + ax[2] * ax[2]) || 1e-4;
  ax = [ax[0] / L, ax[1] / L, ax[2] / L];
  var h = Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  var u = [h[1] * ax[2] - h[2] * ax[1], h[2] * ax[0] - h[0] * ax[2], h[0] * ax[1] - h[1] * ax[0]];
  var ul = Math.sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]); u = [u[0] / ul, u[1] / ul, u[2] / ul];
  var v = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
  var f = o.flat || 1, rings = [];
  function ring(t, r) { rings.push({ c: [p0[0] + ax[0] * t, p0[1] + ax[1] * t, p0[2] + ax[2] * t], r: [r, r * f] }); }
  ring(-r0 * 0.98, r0 * 0.12); ring(-r0 * 0.6, r0 * 0.8); ring(0, r0);
  ring(L, r1); ring(L + r1 * 0.6, r1 * 0.8); ring(L + r1 * 0.98, r1 * 0.12);
  return this.tube(rings, mat, hex, { seg: o.seg || 7, u: u, v: v, w: bone, uv: o.uv, girth: 0.08 });
};

ShapeBuilder.prototype.build = function (skinned) {
  var g = new THREE.BufferGeometry(), all = [], mats = [], start = 0;
  g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
  if (skinned) {
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
  }
  for (var m = 0; m < 4; m++) {
    if (!this.idx[m].length) continue;
    all = all.concat(this.idx[m]);
    g.addGroup(start, this.idx[m].length, mats.length);
    start += this.idx[m].length;
    mats.push(m);
  }
  g.setIndex(all);
  g.userData.mats = mats;      // hangi malzemeler, hangi sırayla
  g.userData.shared = true;    // bütün karakterler ortak kullanır; silinmez
  return g;
};
