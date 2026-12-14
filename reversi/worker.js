importScripts('core.js');
onmessage = e => {
  const d = e.data, R = Reversi; let out;
  if (d.cmd == 'think') { const r = R.think(d.b, d.side, { level: d.level }); out = { move: r.move, info: r.info } }
  else if (d.cmd == 'daily') out = { pz: R.genDaily(d.date) };
  else if (d.cmd == 'reply') out = { move: R.puzzleReply(d.b, d.side) };
  else if (d.cmd == 'val') out = { v: R.solveVal(d.b, d.side) };
  else if (d.cmd == 'all') out = { all: R.solveAll(d.b, d.side) };
  postMessage(Object.assign({ id: d.id }, out));
};
