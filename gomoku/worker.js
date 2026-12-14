importScripts('core.js');
onmessage = e => { const d = e.data; const r = Gomoku.think(d.b, d.side, { level: d.level, renju: d.renju }); postMessage({ id: d.id, move: r.move, info: r.info }) };
