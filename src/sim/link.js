// The line to the Windows launcher (WebView2). Without a launcher it is silent.
//   out: "tracker:connect" when a shot can be taken, "tracker:pause" when play is left
//   in:  JSON objects; only {"type":"shot",...} concerns the game
export function createLink(onMessage,host=globalThis.chrome?.webview ?? null) {
  let open=false;
  host?.addEventListener('message',event=>onMessage(event.data));
  const post=text=>{try {host?.postMessage(text);} catch (error) {console.warn('launcher',error);}};
  return {
    hosted:Boolean(host),
    get open() {return open;},
    connect() {if (!open) {open=true;post('tracker:connect');}},
    pause() {if (open) {open=false;post('tracker:pause');}},
  };
}
