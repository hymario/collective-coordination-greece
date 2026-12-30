// Collective Coordination — τοπικός QR encoder (byte mode, EC level M, versions 1-10)
// Χωρίς εξωτερικές βιβλιοθήκες ή API. Δημιουργεί QR για URL έως ~213 χαρακτήρες.
(function (global) {
  "use strict";

  // [συνολικά codewords, EC ανά block, μεγέθη data blocks]
  var TABLE = {
    1: [26, 10, [16]],
    2: [44, 16, [28]],
    3: [70, 26, [44]],
    4: [100, 18, [32, 32]],
    5: [134, 24, [43, 43]],
    6: [172, 16, [27, 27, 27, 27]],
    7: [196, 18, [31, 31, 31, 31]],
    8: [242, 22, [38, 38, 39, 39]],
    9: [292, 22, [36, 36, 36, 37, 37]],
    10: [346, 26, [43, 43, 43, 43, 44]]
  };
  var ALIGN = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30],
    6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50]
  };
  var REMAINDER = { 1: 0, 2: 7, 3: 7, 4: 7, 5: 7, 6: 7, 7: 0, 8: 0, 9: 0, 10: 0 };
  var VERSION_INFO = { 7: 0x07c94, 8: 0x085bc, 9: 0x09a99, 10: 0x0a4d3 };

  // GF(256) με πρωτεύον πολυώνυμο 0x11d
  var EXP = new Array(512), LOG = new Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x; LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();
  function gfMul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }

  function rsGenerator(degree) {
    var poly = [1];
    for (var i = 0; i < degree; i++) {
      var next = new Array(poly.length + 1).fill(0);
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= gfMul(poly[j], EXP[i]);       // * α^i
        next[j + 1] ^= poly[j];                  // * x
      }
      poly = next;
    }
    return poly; // συντελεστές από χαμηλότερη δύναμη
  }

  function rsRemainder(data, gen) {
    var degree = gen.length - 1;
    var result = new Array(degree).fill(0);
    for (var i = 0; i < data.length; i++) {
      var factor = data[i] ^ result.shift();
      result.push(0);
      for (var j = 0; j < degree; j++) {
        result[j] ^= gfMul(gen[degree - 1 - j], factor);
      }
    }
    return result;
  }

  function utf8Bytes(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.codePointAt(i);
      if (c > 0xffff) i++;
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return out;
  }

  function dataCodewords(bytes, version) {
    var spec = TABLE[version];
    var totalData = spec[2].reduce(function (a, b) { return a + b; }, 0);
    var bits = [];
    function push(val, len) {
      for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    }
    push(0x4, 4); // byte mode
    push(bytes.length, version <= 9 ? 8 : 16);
    bytes.forEach(function (b) { push(b, 8); });
    var capacity = totalData * 8;
    var term = Math.min(4, capacity - bits.length);
    for (var i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    var pads = [0xec, 0x11], p = 0;
    while (bits.length < capacity) { push(pads[p++ % 2], 8); }
    var out = [];
    for (var j = 0; j < bits.length; j += 8) {
      var v = 0;
      for (var k = 0; k < 8; k++) v = (v << 1) | bits[j + k];
      out.push(v);
    }
    return out;
  }

  function finalBits(bytes, version) {
    var spec = TABLE[version], ecLen = spec[1], sizes = spec[2];
    var data = dataCodewords(bytes, version);
    var gen = rsGenerator(ecLen);
    var blocks = [], offset = 0;
    sizes.forEach(function (size) {
      var block = data.slice(offset, offset + size);
      offset += size;
      blocks.push({ data: block, ec: rsRemainder(block, gen) });
    });
    var out = [];
    var maxData = Math.max.apply(null, sizes);
    for (var i = 0; i < maxData; i++)
      blocks.forEach(function (b) { if (i < b.data.length) out.push(b.data[i]); });
    for (var j = 0; j < ecLen; j++)
      blocks.forEach(function (b) { out.push(b.ec[j]); });
    var bits = [];
    out.forEach(function (b) {
      for (var k = 7; k >= 0; k--) bits.push((b >>> k) & 1);
    });
    for (var r = 0; r < REMAINDER[version]; r++) bits.push(0);
    return bits;
  }

  function makeMatrix(version) {
    var size = version * 4 + 17;
    var modules = [], isFunc = [];
    for (var y = 0; y < size; y++) {
      modules.push(new Array(size).fill(false));
      isFunc.push(new Array(size).fill(false));
    }
    function set(x, y, val) {
      if (x >= 0 && x < size && y >= 0 && y < size) {
        modules[y][x] = !!val;
        isFunc[y][x] = true;
      }
    }
    // Timing
    for (var i = 0; i < size; i++) {
      set(i, 6, i % 2 === 0);
      set(6, i, i % 2 === 0);
    }
    // Finders + separators
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) {
        for (var dx = -4; dx <= 4; dx++) {
          var dist = Math.max(Math.abs(dx), Math.abs(dy));
          set(cx + dx, cy + dy, dist !== 2 && dist !== 4);
        }
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    // Alignment patterns
    var centers = ALIGN[version];
    centers.forEach(function (cy) {
      centers.forEach(function (cx) {
        var corner = (cx === centers[0] && cy === centers[0]) ||
                     (cx === centers[0] && cy === centers[centers.length - 1]) ||
                     (cx === centers[centers.length - 1] && cy === centers[0]);
        if (corner) return;
        for (var dy = -2; dy <= 2; dy++)
          for (var dx = -2; dx <= 2; dx++)
            set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      });
    });
    // Δέσμευση format info + dark module
    for (var f = 0; f < 9; f++) { set(8, f, modules[f][8]); set(f, 8, modules[8][f]); }
    for (var g = 0; g < 8; g++) { set(size - 1 - g, 8, false); set(8, size - 1 - g, false); }
    set(8, size - 8, true); // dark module
    // Version info (V >= 7)
    if (version >= 7) {
      var info = VERSION_INFO[version];
      for (var v = 0; v < 18; v++) {
        var bit = ((info >>> v) & 1) !== 0;
        set(size - 11 + (v % 3), Math.floor(v / 3), bit);
        set(Math.floor(v / 3), size - 11 + (v % 3), bit);
      }
    }
    return { size: size, modules: modules, isFunc: isFunc, set: set };
  }

  function drawFormat(m, mask) {
    var data = mask; // EC level M = 00, άρα data = 00 + mask
    var rem = data;
    for (var i = 0; i < 10; i++) rem = (rem << 1) ^ (((rem >>> 9) & 1) ? 0x537 : 0);
    var bits = ((data << 10) | rem) ^ 0x5412;
    function bit(i) { return ((bits >>> i) & 1) !== 0; }
    var size = m.size;
    for (var a = 0; a <= 5; a++) m.set(8, a, bit(a));
    m.set(8, 7, bit(6));
    m.set(8, 8, bit(7));
    m.set(7, 8, bit(8));
    for (var b = 9; b < 15; b++) m.set(14 - b, 8, bit(b));
    for (var c = 0; c < 8; c++) m.set(size - 1 - c, 8, bit(c));
    for (var d = 8; d < 15; d++) m.set(8, size - 15 + d, bit(d));
    m.set(8, size - 8, true);
  }

  function maskBit(mask, x, y) {
    switch (mask) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
      case 5: return ((x * y) % 2 + (x * y) % 3) === 0;
      case 6: return (((x * y) % 2 + (x * y) % 3) % 2) === 0;
      case 7: return (((x + y) % 2 + (x * y) % 3) % 2) === 0;
    }
    return false;
  }

  function penalty(modules, size) {
    var score = 0, x, y;
    // Γραμμές/στήλες με ίδιο χρώμα >= 5
    function runs(get, n) {
      var s = 0, runColor = get(0), runLen = 1;
      for (var i = 1; i < n; i++) {
        if (get(i) === runColor) runLen++;
        else {
          if (runLen >= 5) s += runLen - 2;
          runColor = get(i); runLen = 1;
        }
      }
      if (runLen >= 5) s += runLen - 2;
      return s;
    }
    for (y = 0; y < size; y++) {
      (function (yy) { score += runs(function (i) { return modules[yy][i]; }, size); })(y);
      (function (yy) { score += runs(function (i) { return modules[i][yy]; }, size); })(y);
    }
    // Μπλοκ 2x2
    for (y = 0; y < size - 1; y++)
      for (x = 0; x < size - 1; x++)
        if (modules[y][x] === modules[y][x + 1] &&
            modules[y][x] === modules[y + 1][x] &&
            modules[y][x] === modules[y + 1][x + 1]) score += 3;
    // Ισορροπία μαύρου/άσπρου
    var dark = 0;
    modules.forEach(function (row) { row.forEach(function (c) { if (c) dark++; }); });
    var percent = dark * 100 / (size * size);
    score += Math.floor(Math.abs(percent - 50) / 5) * 10;
    return score;
  }

  function encode(text) {
    var bytes = utf8Bytes(text);
    var version = 0;
    for (var v = 1; v <= 10; v++) {
      var totalData = TABLE[v][2].reduce(function (a, b) { return a + b; }, 0);
      var header = 4 + (v <= 9 ? 8 : 16);
      if (header + bytes.length * 8 <= totalData * 8) { version = v; break; }
    }
    if (!version) throw new Error("Το κείμενο είναι πολύ μεγάλο για QR (max ~213 χαρακτήρες).");
    var bits = finalBits(bytes, version);
    var best = null, bestScore = Infinity;
    for (var mask = 0; mask < 8; mask++) {
      var m = makeMatrix(version);
      var idx = 0, size = m.size;
      for (var right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (var vert = 0; vert < size; vert++) {
          for (var j = 0; j < 2; j++) {
            var x = right - j;
            var upward = ((right + 1) & 2) === 0;
            var y = upward ? size - 1 - vert : vert;
            if (!m.isFunc[y][x]) {
              var bit = idx < bits.length ? bits[idx++] === 1 : false;
              if (maskBit(mask, x, y)) bit = !bit;
              m.modules[y][x] = bit;
            }
          }
        }
      }
      drawFormat(m, mask);
      var score = penalty(m.modules, size);
      if (score < bestScore) { bestScore = score; best = m.modules; }
    }
    return best;
  }

  function draw(canvas, text, targetPx) {
    var modules = encode(text);
    var size = modules.length, quiet = 4;
    var total = size + quiet * 2;
    var scale = Math.max(1, Math.floor((targetPx || 264) / total));
    canvas.width = total * scale;
    canvas.height = total * scale;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#0b1026";
    for (var y = 0; y < size; y++)
      for (var x = 0; x < size; x++)
        if (modules[y][x]) ctx.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale);
    return canvas;
  }

  var api = { encode: encode, draw: draw };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.CCQR = api;
})(typeof window !== "undefined" ? window : globalThis);
