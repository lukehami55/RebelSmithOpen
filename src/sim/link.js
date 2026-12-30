// The line to the Windows launcher (WebView2). Without a launcher it is silent.
//   out: "tracker:connect" when a shot can be taken, "tracker:pause" when play is left
//        "rs:whole" once there is a setup with a way out: the launcher takes its own header away; "rs:exit" that way out
//        (both only to a launcher that says it can: globalThis.rebelsmith.whole, set by its own script before the page's)
//   in:  JSON objects; only {"type":"shot",...} concerns the game
const launcher=()=>globalThis.rebelsmith?.whole?globalThis.chrome?.webview:null;
/** Whether the page has the launcher's whole window, and so the only header there is. */
export const whole=()=>Boolean(launcher());
export const takeWindow=()=>launcher()?.postMessage('rs:whole');
export const leave=()=>launcher()?.postMessage('rs:exit');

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
