// 象棋 AI 執行緒：{id, b, side, level|opt, hist} → {id, move, score, depth}
importScripts('core.js');
onmessage = e => { const d = e.data, opt = Object.assign({}, d.opt || XQ.LEVELS[d.level], { hist: d.hist }); const r = XQ.think(d.b, d.side, opt); postMessage(Object.assign({ id: d.id }, r)) };
