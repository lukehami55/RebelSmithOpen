// Which game the launcher asked for. Without a mode, or with one that does not exist, it is the target game.
const mode=new URLSearchParams(location.search).get('mode')?.toLowerCase();
if (mode==='destruction') import('./sandbox/main.js');
else if (mode==='chase') import('./chase/main.js');
else import('./main.js');
