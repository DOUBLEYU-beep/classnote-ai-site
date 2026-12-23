/* ============================================================
   ClassNote AI — interactive demo engine (runs fully in the browser)
   - Deterministic, cliché-free comment composer (English preview)
   - Report-card comment + "A Letter from Your Teacher" card
   - A4 sheet with cut lines, sized in centimetres
   - Signature background removal (canvas, local)
   - Real .docx / .xlsx export (OOXML built client-side, no upload)
   ============================================================ */
(function () {
  "use strict";

  /* ---------------- comment composer ---------------- */
  var TRAITS = {
    focused:   { label: "Focused listener",  you: ["you settle in quickly and stay with a lesson until the idea is clear", "you listen closely, and your questions show you have been following every step", "you give the lesson your full attention, even on busy afternoons"],
                                              name: ["settles in quickly and stays with a lesson until the idea is clear", "listens closely, and asks questions that show real attention", "gives the lesson full attention, even on busy afternoons"] },
    kind:      { label: "Kind helper",       you: ["you notice when a classmate needs a hand, and you offer it quietly", "you look after the people around you without waiting to be asked", "you are gentle with others, and the class is calmer because of it"],
                                              name: ["notices when a classmate needs a hand and offers it quietly", "looks after the people around them without waiting to be asked", "is gentle with others, and the class is calmer because of it"] },
    curious:   { label: "Curious thinker",   you: ["you ask the question that helps the whole group see a problem differently", "you keep wondering about things long after the lesson ends", "you like to test an idea before you accept it"],
                                              name: ["asks the question that helps the whole group see a problem differently", "keeps wondering about things long after the lesson ends", "likes to test an idea before accepting it"] },
    steady:    { label: "Steady effort",     you: ["you keep going on the days when the work is slow, and it shows", "you come back to a tricky problem until it makes sense", "you work at a steady pace and finish what you start"],
                                              name: ["keeps going on the days when the work is slow, and it shows", "comes back to a tricky problem until it makes sense", "works at a steady pace and finishes what they start"] },
    quiet:     { label: "Quiet observer",    you: ["you spot details that others walk past", "your written work often says what you have not said out loud", "you watch carefully before you join in, and then you contribute something thoughtful"],
                                              name: ["notices details that others walk past", "writes work that often says what has not been said out loud", "watches carefully before joining in, then contributes something thoughtful"] },
    lively:    { label: "Lively energy",     you: ["you bring energy into group work, and you are learning when to let others lead", "your enthusiasm lifts the table you are working at", "you throw yourself into activities and bring others along"],
                                              name: ["brings energy into group work and is learning when to let others lead", "brings enthusiasm that lifts the whole table", "throws themselves into activities and brings others along"] },
    neat:      { label: "Careful handwriting", you: ["your handwriting has become steadier, and your pages are easy to follow", "you take care with the way your work is set out", "you check the small details, and your exercise books show it"],
                                              name: ["has steadier handwriting, and pages that are easy to follow", "takes care with the way work is set out", "checks the small details, as the exercise books show"] },
    confident: { label: "Growing confidence", you: ["you have started to share answers even when you are not sure they are perfect", "you speak up more often now, and your ideas deserve to be heard", "you try things in front of the class that you would once have avoided"],
                                              name: ["has started to share answers even when unsure they are perfect", "speaks up more often now, with ideas that deserve to be heard", "tries things in front of the class that were once avoided"] }
  };
  var TRAIT_KEYS = Object.keys(TRAITS);

  var CLICHES = ["hardworking", "hard-working", "hard working", "positive attitude", "active and enthusiastic", "excellent student", "good student", "keep it up", "keep up the good work", "well-behaved", "well behaved", "respects teachers", "loves learning", "smart kid", "nice student"];

  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function pick(arr, seed) { return arr[seed % arr.length]; }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function lower1(s) { return s ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
  function clean(s) { return (s || "").replace(/\s+/g, " ").trim(); }
  function stripEnd(s) { return s.replace(/[\s.!?,;:]+$/, ""); }

  function gradeBand(g) { g = Number(g); return g <= 2 ? "early" : g <= 4 ? "middle" : "upper"; }

  // Turn the teacher's note about one small moment into a clause after "when you ..." / "when <Name> ..."
  function momentClause(moment, subj) {
    var m = stripEnd(clean(moment));
    if (!m) return "";
    if (subj === "you") m = m.replace(/\b(his|him)\b/gi, "your").replace(/\b(he|she)\b/gi, "you").replace(/\bherself\b|\bhimself\b/gi, "yourself");
    else m = m.replace(/\byour\b/gi, "their").replace(/\byou\b/gi, "they").replace(/\byourself\b/gi, "themselves");
    var rep = subj === "you" ? "you" : subj;
    if (/^you\b/i.test(m)) m = m.replace(/^you\b/i, rep);
    else if (/^(he|she|they)\b/i.test(m)) m = m.replace(/^(he|she|they)\b/i, rep);
    else m = rep + " " + lower1(m);
    return m;
  }

  var MEM_YOU = ["I still remember when", "I often think of the day", "One moment stays with me: the day", "I won't forget the time"];
  var MEM_NAME = ["I still remember when", "I often think of the day", "One moment stays with me: the day", "I won't forget the time"];

  var HOPE = {
    early:  { you: ["Next term, I hope you keep asking your questions out loud, because the class learns from them too.", "Next term, I hope you keep noticing the little things, and keep sharing them with us."],
              name: ["Next term, I hope {N} keeps asking questions out loud, because the class learns from them too.", "Next term, I hope {N} keeps noticing the little things and sharing them with us."] },
    middle: { you: ["Next term, I hope you trust your own ideas a little sooner and share them before you are sure they are perfect.", "Next term, I hope you carry this care into something that feels difficult at first."],
              name: ["Next term, I hope {N} trusts their own ideas a little sooner and shares them before feeling sure.", "Next term, I hope {N} carries this care into something that feels difficult at first."] },
    upper:  { you: ["As you move towards the end of primary school, I hope you keep the habit of noticing others, and keep backing your own thinking.", "In the terms ahead, I hope you keep choosing the careful, generous way of doing things, even when nobody is watching."],
              name: ["As {N} moves towards the end of primary school, I hope they keep noticing others and keep backing their own thinking.", "In the terms ahead, I hope {N} keeps choosing the careful, generous way of doing things."] }
  };

  var PROGRESS_YOU = ["This term, that same care has started to show in the way you approach your work.", "Across the term, I have watched this grow into a habit you can rely on."];
  var PROGRESS_NAME = ["This term, that same care has started to show in the way {N} approaches work.", "Across the term, I have watched this grow into a habit {N} can rely on."];

  function progressText(progress, subj, name, seed) {
    var p = stripEnd(clean(progress));
    if (!p) return (subj === "you" ? pick(PROGRESS_YOU, seed) : pick(PROGRESS_NAME, seed)).replace(/\{N\}/g, name);
    var poss = name + "'s";
    if (subj === "you") {
      p = p.replace(/\b(his|her|their)\b/gi, "your").replace(/\b(he|she|they)\b/gi, "you")
           .replace(/\b(you|they)(?: (now|also|often|always|sometimes))? ([a-z]+(?:s|es))\b/gi, function (m, pr, adv, v) { return pr + (adv ? " " + adv : "") + " " + deThird(v); })
           .replace(/\byourself\b/gi, "yourself");
    } else {
      p = p.replace(/\b(his|her|their|your)\b/gi, poss).replace(/\b(he|she|they|you)\b/gi, name);
    }
    if (p.indexOf(name) !== 0) p = lower1(p);
    return "In class this term, " + p + ".";
  }

  /**
   * Compose a comment.
   * opts: { name, grade, traits:[keys], moment, progress, length:'short'|'standard'|'letter', variant:number, avoidOpener:Set }
   */
  function compose(opts) {
    var name = clean(opts.name) || "Alex";
    var traits = (opts.traits && opts.traits.length ? opts.traits : ["steady"]).filter(function (t) { return TRAITS[t]; });
    var variant = opts.variant || 0;
    var seed = hash(name + "|" + traits.join(",") + "|" + (opts.moment || "")) + variant * 7919;
    var band = gradeBand(opts.grade);
    var t1 = TRAITS[traits[0]], t2 = traits[1] ? TRAITS[traits[1]] : null;
    var hasMoment = !!clean(opts.moment);

    // report style: third person, addressed to families reading the report booklet
    var FRAMES = [
      function (a, b) { return name + " is a pupil who " + a + (b ? ((a + b).indexOf(",") !== -1 ? ", and who " + b : " and who " + b) : "") + "."; },
      function (a, b) { return "This term, " + name + " " + a + (b ? ", and " + b : "") + "."; },
      function (a, b) { return name + " " + a + (b ? ", and " + b : "") + "."; },
      function (a, b) { return "In our class, " + name + " " + a + (b ? ", and " + b : "") + "."; }
    ];
    var fi = seed % FRAMES.length;
    if (opts.avoidOpener) { for (var k = 0; k < FRAMES.length && opts.avoidOpener.has(fi); k++) fi = (fi + 1) % FRAMES.length; opts.avoidOpener.add(fi); }
    var a3 = pick(t1.name, (seed >>> 3) + variant), b3 = t2 ? pick(t2.name, (seed >>> 5) + variant) : "";
    var parts = [FRAMES[fi](a3, b3)];

    if (hasMoment) {
      var lead = pick(MEM_NAME, (seed >>> 2) + variant);
      var clause = momentClause(opts.moment, name);
      parts.push(lead === "One moment stays with me: the day" ? lead + " " + clause + "." : lead + " " + clause + ".");
    }
    if (opts.length !== "short") parts.push(progressText(opts.progress, "name", name, seed >>> 4));
    if (opts.length === "letter") parts.push(pick(HOPE[band].name, seed >>> 6).replace(/\{N\}/g, name));
    var report = parts.join(" ");

    // letter style: addressed to the child ("Dear <Name>, ... you ...")
    var L = [];
    var join2 = function (a, b) { return b ? a + ((a + b).indexOf(",") !== -1 ? "; " : ", and ") + b : a; };
    var y1 = pick(t1.you, (seed >>> 3) + variant), y2 = t2 ? pick(t2.you, (seed >>> 5) + variant) : "";
    var openers = [
      "I have noticed that " + join2(y1, y2) + ".",
      "This term, " + join2(y1, y2) + ".",
      "Something I value about you: " + join2(y1, y2) + "."
    ];
    L.push(pick(openers, fi));
    if (hasMoment) {
      var lm = pick(MEM_YOU, (seed >>> 2) + variant);
      L.push(lm + " " + momentClause(opts.moment, "you") + ".");
    }
    if (opts.length !== "short") L.push(progressText(opts.progress, "you", name, seed >>> 4));
    L.push(pick(HOPE[band].you, seed >>> 6));
    var letter = L.join(" ");

    var found = CLICHES.filter(function (c) { return (report + " " + letter).toLowerCase().indexOf(c) !== -1; });
    return { report: report, letter: letter, openerIndex: fi, cliches: found, words: report.split(/\s+/).length };
  }

  // "you settle in" -> "settles in"; "your handwriting has" -> "has" (handled by name forms already being third-person)
  function thirdify(s) { return s; }
  function theyify(s) {
    // name-forms are third-person verb phrases ("notices ..."), or start with "has"/"is"; convert "has" -> "they have"
    if (/^(notices|looks|asks|keeps|likes|works|comes|watches|brings|throws|takes|checks|speaks|tries|gives|listens|settles)\b/.test(s)) return "they " + deThird(s);
    if (/^has\b/.test(s)) return s.replace(/^has\b/, "they have");
    if (/^is\b/.test(s)) return s.replace(/^is\b/, "they are");
    return s;
  }
  function deThird(s) {
    return s.replace(/^(\w+?)(ies)\b/, "$1y").replace(/^(\w+?(s|x|ch|sh|o))es\b/, "$1").replace(/^(\w+?)s\b/, "$1");
  }

  window.ClassNoteComposer = { compose: compose, TRAITS: TRAITS, TRAIT_KEYS: TRAIT_KEYS, CLICHES: CLICHES };

  /* ---------------- signature background removal ---------------- */
  function maxFilter1D(src, w, h, r, horizontal, dst) {
    if (horizontal) {
      for (var y = 0; y < h; y++) { var row = y * w; for (var x = 0; x < w; x++) { var m = 0; for (var k = -r; k <= r; k++) { var xx = x + k; if (xx < 0 || xx >= w) continue; var v = src[row + xx]; if (v > m) m = v; } dst[row + x] = m; } }
    } else {
      for (var x2 = 0; x2 < w; x2++) { for (var y2 = 0; y2 < h; y2++) { var m2 = 0; for (var k2 = -r; k2 <= r; k2++) { var yy = y2 + k2; if (yy < 0 || yy >= h) continue; var v2 = src[yy * w + x2]; if (v2 > m2) m2 = v2; } dst[y2 * w + x2] = m2; } }
    }
  }
  function boxBlur(src, w, h, r) {
    var tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    for (var y = 0; y < h; y++) { var sum = 0, row = y * w; for (var x = -r; x <= r; x++) sum += src[row + Math.min(w - 1, Math.max(0, x))]; for (var x1 = 0; x1 < w; x1++) { tmp[row + x1] = sum / (2 * r + 1); sum += src[row + Math.min(w - 1, x1 + r + 1)] - src[row + Math.max(0, x1 - r)]; } }
    for (var x3 = 0; x3 < w; x3++) { var s2 = 0; for (var y0 = -r; y0 <= r; y0++) s2 += tmp[Math.min(h - 1, Math.max(0, y0)) * w + x3]; for (var y3 = 0; y3 < h; y3++) { out[y3 * w + x3] = s2 / (2 * r + 1); s2 += tmp[Math.min(h - 1, y3 + r + 1) * w + x3] - tmp[Math.max(0, y3 - r) * w + x3]; } }
    return out;
  }
  // Local-background normalisation: compares each pixel with the bright paper around it, so shadows and uneven lighting drop out.
  function extractSignature(img, strength) {
    var maxSide = 1200, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    if (Math.max(w, h) > maxSide) { var sc = maxSide / Math.max(w, h); w = Math.round(w * sc); h = Math.round(h * sc); }
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var ctx = c.getContext("2d", { willReadFrequently: true }); ctx.drawImage(img, 0, 0, w, h);
    var id = ctx.getImageData(0, 0, w, h), d = id.data, n = w * h;
    var L = new Float32Array(n);
    for (var i = 0; i < n; i++) L[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    var win = Math.max(14, Math.min(40, Math.round(Math.max(w, h) * 0.035)));
    var t1 = new Float32Array(n), t2 = new Float32Array(n);
    maxFilter1D(L, w, h, win, true, t1); maxFilter1D(t1, w, h, win, false, t2);
    var bg = boxBlur(t2, w, h, Math.round(win / 2));
    var lo = strength, hi = Math.min(0.9, lo + 0.34);
    var x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (var j = 0; j < n; j++) {
      var dark = 1 - L[j] / Math.max(bg[j], 1);
      var t = (dark - lo) / (hi - lo); t = Math.max(0, Math.min(1, t)); t = t * t * (3 - 2 * t);
      var al = Math.round(t * 255);
      d[j * 4 + 3] = al;
      if (al > 24) { var px = j % w, py = (j / w) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
    }
    ctx.putImageData(id, 0, 0);
    if (x1 < x0) return null;
    var pad = 8; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    var o = document.createElement("canvas"); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    o.getContext("2d").drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  }
  window.ClassNoteSignature = { extract: extractSignature };

  /* ---------------- tiny ZIP writer (store) for .docx / .xlsx ---------------- */
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = typeof f.data === "string" ? enc.encode(f.data) : f.data, crc = crc32(data);
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true); ch.setUint16(30, 0, true); ch.setUint16(32, 0, true); ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + data.length;
    });
    var cdSize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]));
  }
  function xmlEsc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function download(blob, filename) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }
  function buildDocx(rows, meta) {
    var body = '<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:after="240"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t>' + xmlEsc(meta.title) + '</w:t></w:r></w:p>';
    rows.forEach(function (r, i) {
      body += '<w:p><w:pPr><w:spacing w:before="200" w:after="60"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>' + (i + 1) + '. ' + xmlEsc(r.name) + '  ·  Grade ' + xmlEsc(r.grade) + '</w:t></w:r></w:p>';
      body += '<w:p><w:pPr><w:spacing w:after="120" w:line="300" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' + xmlEsc(r.comment) + '</w:t></w:r></w:p>';
    });
    body += '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>';
    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body + '</w:body></w:document>';
    return zip([
      { name: "[Content_Types].xml", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>' },
      { name: "_rels/.rels", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' },
      { name: "docProps/core.xml", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>' + xmlEsc(meta.title) + '</dc:title><dc:creator>ClassNote AI demo</dc:creator></cp:coreProperties>' },
      { name: "word/document.xml", data: doc }
    ]);
  }
  function colName(i) { return String.fromCharCode(65 + i); }
  function buildXlsx(rows) {
    var head = ["No.", "Name", "Grade", "Traits", "Specific moment", "Comment", "Words"];
    var data = [head].concat(rows.map(function (r, i) { return [String(i + 1), r.name, "Grade " + r.grade, r.traits, r.moment, r.comment, String(r.comment.split(/\s+/).length)]; }));
    var sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="6" customWidth="1"/><col min="2" max="2" width="14" customWidth="1"/><col min="3" max="3" width="10" customWidth="1"/><col min="4" max="5" width="28" customWidth="1"/><col min="6" max="6" width="90" customWidth="1"/><col min="7" max="7" width="8" customWidth="1"/></cols><sheetData>';
    data.forEach(function (row, ri) {
      sheet += '<row r="' + (ri + 1) + '">';
      row.forEach(function (v, ci) { sheet += '<c r="' + colName(ci) + (ri + 1) + '" t="inlineStr"' + (ri === 0 ? ' s="1"' : '') + '><is><t xml:space="preserve">' + xmlEsc(v) + '</t></is></c>'; });
      sheet += '</row>';
    });
    sheet += '</sheetData></worksheet>';
    return zip([
      { name: "[Content_Types].xml", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { name: "_rels/.rels", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: "xl/workbook.xml", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Class comments" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { name: "xl/_rels/workbook.xml.rels", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: "xl/styles.xml", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>' },
      { name: "xl/worksheets/sheet1.xml", data: sheet }
    ]);
  }
  window.ClassNoteExport = { docx: buildDocx, xlsx: buildXlsx, download: download };

  /* ---------------- demo UI ---------------- */
  var SAMPLE_CLASS = [
    { name: "Maya",  grade: 3, traits: ["focused", "kind"],    moment: "returned a lost pencil case to the office without being asked", progress: "reading has become more fluent, and work is checked before it is handed in" },
    { name: "Leo",   grade: 3, traits: ["curious", "lively"],  moment: "asked why shadows change length during the day, and tested it with a ruler at lunch", progress: "maths explanations are clearer when the problem is drawn first" },
    { name: "Hana",  grade: 3, traits: ["quiet", "neat"],      moment: "left a hand-drawn map on my desk so the new pupil could find the library", progress: "her stories now have a beginning, a middle and a careful ending" },
    { name: "Omar",  grade: 3, traits: ["steady", "confident"], moment: "kept practising the times tables every morning until he could beat his own time", progress: "reading aloud in front of the class now happens once or twice a week" },
    { name: "Iris",  grade: 3, traits: ["kind", "steady"],     moment: "stayed behind to help tidy the art room after the clay lesson", progress: "her science notes are more organised than at the start of term" },
    { name: "Jonas", grade: 3, traits: ["lively", "curious"],  moment: "taught the group a clapping rhythm that helped everyone remember the poem", progress: "waiting for a turn during discussions now happens more often" }
  ];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var sigState = { dataUrl: null };

  function initDemo(root) {
    var form = $(".demo-form", root);
    if (!form) return;
    var state = { name: "Maya", grade: 3, traits: ["focused", "kind"], moment: SAMPLE_CLASS[0].moment, progress: SAMPLE_CLASS[0].progress, length: "letter", paper: "books", view: "card", variant: 0, style: "letter", sign: true, w: 12, h: 8.6 };

    var nameI = $("#d-name", root), gradeS = $("#d-grade", root), momentT = $("#d-moment", root), progressT = $("#d-progress", root);
    var chipsBox = $("#d-traits", root);
    TRAIT_KEYS.forEach(function (k) {
      var b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.dataset.trait = k; b.textContent = TRAITS[k].label; b.setAttribute("aria-pressed", state.traits.indexOf(k) !== -1 ? "true" : "false");
      b.addEventListener("click", function () {
        var i = state.traits.indexOf(k);
        if (i !== -1) { if (state.traits.length > 1) state.traits.splice(i, 1); }
        else { if (state.traits.length >= 2) state.traits.shift(); state.traits.push(k); }
        state.variant = 0; syncChips(); render();
      });
      chipsBox.appendChild(b);
    });
    function syncChips() { $all(".chip", chipsBox).forEach(function (b) { b.setAttribute("aria-pressed", state.traits.indexOf(b.dataset.trait) !== -1 ? "true" : "false"); }); }

    nameI.value = state.name; gradeS.value = String(state.grade); momentT.value = state.moment; if (progressT) progressT.value = state.progress;
    nameI.addEventListener("input", function () { state.name = nameI.value; state.variant = 0; render(); });
    gradeS.addEventListener("change", function () { state.grade = Number(gradeS.value); render(); });
    momentT.addEventListener("input", function () { state.moment = momentT.value; state.variant = 0; render(); });
    if (progressT) progressT.addEventListener("input", function () { state.progress = progressT.value; render(); });

    $all("[data-example]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var s = SAMPLE_CLASS[Number(b.dataset.example)];
        state.name = s.name; state.grade = s.grade; state.traits = s.traits.slice(); state.moment = s.moment; state.progress = s.progress; state.variant = 0;
        nameI.value = s.name; gradeS.value = String(s.grade); momentT.value = s.moment; if (progressT) progressT.value = s.progress; syncChips(); render();
      });
    });
    function seg(attr, key, cb) {
      $all("[data-" + attr + "]", root).forEach(function (b) {
        b.addEventListener("click", function () {
          state[key] = b.dataset[attr];
          $all("[data-" + attr + "]", root).forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
          if (cb) cb(); render();
        });
      });
    }
    seg("length", "length");
    seg("paper", "paper");
    seg("view", "view");
    seg("style", "style");

    var another = $("#d-another", root);
    if (another) another.addEventListener("click", function () { state.variant++; render(); });
    var copyBtn = $("#d-copy", root);
    if (copyBtn) copyBtn.addEventListener("click", function () {
      var txt = currentText();
      var done = function () { var s = $("#d-status", root); if (s) { s.textContent = "Copied"; setTimeout(function () { s.textContent = ""; }, 1600); } };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, done); else done();
    });
    var signToggle = $("#d-sign", root);
    if (signToggle) signToggle.addEventListener("change", function () { state.sign = signToggle.checked; render(); });
    var wI = $("#d-w", root), hI = $("#d-h", root);
    if (wI) wI.addEventListener("input", function () { state.w = clampNum(wI.value, 5, 20, 12); render(); });
    if (hI) hI.addEventListener("input", function () { state.h = clampNum(hI.value, 4, 14, 8.6); render(); });

    var last = null;
    function currentText() { return state.style === "report" ? last.report : "Dear " + (clean(state.name) || "Alex") + ",\n\n" + last.letter; }

    function render() {
      last = compose(state);
      var name = clean(state.name) || "Alex";
      var text = state.style === "report" ? last.report : last.letter;
      var momentClean = stripEnd(clean(state.moment));
      var bodyHtml = highlight(text, momentClean);
      $all("[data-card]", root).forEach(function (card) {
        card.dataset.paper = state.paper;
        $(".c-title", card).textContent = state.style === "report" ? "End-of-Term Note" : "A Letter from Your Teacher";
        $(".c-dear", card).textContent = state.style === "report" ? name : "Dear " + name + ",";
        $(".c-body", card).innerHTML = bodyHtml;
        $(".c-sign-name", card).textContent = "Ms. Harper · Grade " + state.grade;
        var img = $(".c-sign img", card);
        if (img) { img.style.display = state.sign && sigState.dataUrl ? "block" : "none"; if (sigState.dataUrl) img.src = sigState.dataUrl; }
      });
      var stage = $(".stage", root); if (stage) stage.dataset.view = state.view;
      layoutA4(root, state);
      var wc = $("#d-words", root); if (wc) wc.textContent = text.split(/\s+/).length + " words";
      var cn = $("#d-cliche", root);
      if (cn) cn.innerHTML = last.cliches.length ? "Contains stock phrases: <b>" + last.cliches.join(", ") + "</b>" : "Stock-phrase check: <b>no clichés detected</b>. The highlighted line is the moment you entered.";
      var out = $("#d-text", root); if (out) out.textContent = text;
      document.dispatchEvent(new CustomEvent("classnote:render", { detail: { state: state, result: last } }));
    }

    function highlight(text, moment) {
      var esc = escapeHtml(text);
      if (!moment) return esc;
      var core = escapeHtml(moment.replace(/^you\s+/i, "").replace(/^(he|she|they)\s+/i, ""));
      var idx = esc.toLowerCase().indexOf(core.toLowerCase());
      if (idx === -1 || core.length < 4) return esc;
      return esc.slice(0, idx) + "<mark>" + esc.slice(idx, idx + core.length) + "</mark>" + esc.slice(idx + core.length);
    }

    // sample signature
    if ($(".c-sign img", root)) {
      loadSampleSignature(function (url) { sigState.dataUrl = url; render(); document.dispatchEvent(new CustomEvent("classnote:signature", { detail: url })); });
    }
    render();
    root._classnote = { state: state, render: render, getResult: function () { return last; } };
  }

  function clampNum(v, lo, hi, d) { v = parseFloat(v); if (isNaN(v)) return d; return Math.max(lo, Math.min(hi, v)); }
  function escapeHtml(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function layoutA4(root, state) {
    var grid = $(".a4-grid", root); if (!grid) return;
    var W = 21, H = 29.7, gap = 0;
    var cols = Math.max(1, Math.floor(W / state.w)), rows = Math.max(1, Math.floor(H / state.h));
    grid.style.gridTemplateColumns = "repeat(" + cols + ", " + (state.w / W * 100) + "%)";
    grid.style.gridTemplateRows = "repeat(" + rows + ", " + (state.h / H * 100) + "%)";
    grid.style.justifyContent = "center"; grid.style.alignContent = "center";
    var n = cols * rows;
    var tpl = $(".card-wrap .card", root);
    while (grid.children.length > n) grid.removeChild(grid.lastChild);
    while (grid.children.length < n) { var cell = document.createElement("div"); cell.className = "a4-cell"; cell.appendChild(tpl.cloneNode(true)); grid.appendChild(cell); }
    // refresh clones with current card content
    $all(".a4-cell", grid).forEach(function (cell) { var fresh = tpl.cloneNode(true); cell.replaceChild(fresh, cell.firstChild); });
    var note = $(".a4-note", root);
    if (note) note.textContent = "A4 · " + state.w + " × " + state.h + " cm cards · " + cols + " × " + rows + " = " + n + " per sheet · dashed cut lines";
  }

  var samplePromise = null;
  function loadSampleSignature(cb) {
    if (!samplePromise) {
      samplePromise = new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () { try { var c = extractSignature(img, 0.16); resolve(c ? c.toDataURL("image/png") : null); } catch (e) { resolve(null); } };
        img.onerror = function () { resolve(null); };
        img.src = "assets/img/signature-sample.jpg";
      });
    }
    samplePromise.then(cb);
  }
  window.ClassNoteSampleSignature = loadSampleSignature;

  /* ---------------- class roster panel (demo page) ---------------- */
  function initRoster() {
    var panel = $("#roster"); if (!panel) return;
    var tbody = $("tbody", panel);
    var rows = [];
    function build() {
      var used = new Set();
      rows = SAMPLE_CLASS.map(function (s, i) {
        if (i % 3 === 0) used = new Set();
        var r = compose({ name: s.name, grade: s.grade, traits: s.traits, moment: s.moment, progress: s.progress, length: "standard", avoidOpener: used });
        return { name: s.name, grade: s.grade, traits: s.traits.map(function (t) { return TRAITS[t].label; }).join(", "), moment: s.moment, comment: r.report };
      });
      tbody.innerHTML = rows.map(function (r, i) { return "<tr><td>" + (i + 1) + "</td><td>" + escapeHtml(r.name) + "</td><td>" + escapeHtml(r.traits) + "</td><td class='cm'>" + escapeHtml(r.comment) + "</td></tr>"; }).join("");
      var uniq = new Set(rows.map(function (r) { return r.comment.split(/[,.;:]/)[0]; }));
      var u = $("#roster-unique", panel); if (u) u.textContent = uniq.size + " of " + rows.length + " comments open differently";
    }
    build();
    $("#roster-docx", panel).addEventListener("click", function () { download(buildDocx(rows, { title: "End-of-Term Comments · Grade 3 (demo class)" }), "ClassNote-demo-class-comments.docx"); });
    $("#roster-xlsx", panel).addEventListener("click", function () { download(buildXlsx(rows), "ClassNote-demo-class-summary.xlsx"); });
  }

  /* ---------------- signature lab (demo page) ---------------- */
  function initSigLab() {
    var lab = $("#siglab"); if (!lab) return;
    var before = $("#sig-before", lab), after = $("#sig-after", lab), range = $("#sig-strength", lab), out = $("#sig-strength-val", lab), status = $("#sig-status", lab), useBtn = $("#sig-use", lab);
    var current = new Image();
    function run() {
      if (!current.naturalWidth) return;
      var t0 = performance.now();
      var c = extractSignature(current, Number(range.value) / 100);
      var ctx = after.getContext("2d");
      after.width = 1200; after.height = 620; ctx.clearRect(0, 0, after.width, after.height);
      if (!c) { status.textContent = "No clear strokes found. Move the slider left."; return; }
      var s = Math.min(after.width * 0.84 / c.width, after.height * 0.8 / c.height);
      ctx.drawImage(c, (after.width - c.width * s) / 2, (after.height - c.height * s) / 2, c.width * s, c.height * s);
      status.textContent = "Background removed locally in " + Math.max(1, Math.round(performance.now() - t0)) + " ms · transparent PNG";
      lab._png = c.toDataURL("image/png");
    }
    function loadSrc(src) { current = new Image(); current.onload = function () { before.src = src; run(); }; current.src = src; }
    range.addEventListener("input", function () { out.textContent = range.value + "%"; run(); });
    $("#sig-reset", lab).addEventListener("click", function () { loadSrc("assets/img/signature-sample.jpg"); });
    $("#sig-upload", lab).addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var rd = new FileReader(); rd.onload = function () { loadSrc(rd.result); }; rd.readAsDataURL(f);
    });
    if (useBtn) useBtn.addEventListener("click", function () {
      if (!lab._png) return;
      sigState.dataUrl = lab._png;
      $all(".c-sign img").forEach(function (img) { img.src = lab._png; img.style.display = "block"; });
      var t = $("#d-sign"); if (t) t.checked = true;
      useBtn.textContent = "Applied to the card";
      setTimeout(function () { useBtn.textContent = "Use on the card above"; }, 1600);
    });
    loadSrc("assets/img/signature-sample.jpg");
  }

  document.addEventListener("DOMContentLoaded", function () {
    $all("[data-demo]").forEach(initDemo);
    initRoster();
    initSigLab();
  });
})();
