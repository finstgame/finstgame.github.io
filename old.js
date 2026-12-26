/* 古いURL（finstgame.github.io）に置く案内。記録を付けて新しいURLへ移す */
(async () => {
  const T = FinstTransfer, get = id => document.getElementById(id);
  const page = /\/effects(\.html)?$/.test(location.pathname) ? "effects" : "";
  let store = { getItem: () => null };
  try{ store = localStorage; }catch{}
  const url = T.link(store, page, location.search, location.hash);
  get("open").href = url;

  /* 端末に残ったゲーム本体の控えを片付ける。終わらなくても1秒で先へ進む */
  const clean = (async () => {
    try{
      for(const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
      for(const k of await caches.keys()) if(k.startsWith("finst-")) await caches.delete(k);
    }catch{}
  })();
  await Promise.race([clean, new Promise(r => setTimeout(r, 1000))]);

  /* iPhoneのホーム画面版は、新しいURLと保存場所が別なので自動では渡せない */
  if(navigator.standalone === true){
    const record = T.read(store);
    if(Object.keys(record).length){
      get("app").hidden = get("code").hidden = get("copy").hidden = get("status").hidden = false;
      get("open").classList.add("sub");
      get("code").value = T.encode(record);
      get("copy").onclick = async () => {
        try{ await navigator.clipboard.writeText(get("code").value); }
        catch{ get("code").select(); if(!document.execCommand("copy")){ get("status").textContent = "コードを長押ししてコピーしてください。"; return; } }
        get("status").textContent = "コピーしました。";
      };
    }
    get("page").hidden = false;
    return;
  }
  location.replace(url);
  setTimeout(() => { get("page").hidden = false; }, 1500);   // 移れなかったときのためにボタンを出す
})();
