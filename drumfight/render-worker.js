// 在背景算配樂，畫面不會卡住
importScripts('core.js', 'synth.js');
onmessage = e => { const s = self.DrumCore.SONGS.find(x => x.id === e.data.id), a = self.DrumSynth.render(self.DrumCore.build(s), e.data.sr); postMessage({ id: s.id, sr: a.sr, L: a.L, R: a.R }, [a.L.buffer, a.R.buffer]) };
