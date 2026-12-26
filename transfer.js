/* 古いURL（finstgame.github.io）から finstgame.com へ、端末の記録を渡す。
   記録はアドレスの # より後ろに載せる。# の後ろはサーバーへ送られない。 */
(() => {
  const NEW_SITE = "https://finstgame.com";
  const OLD_ORIGIN = "https://finstgame.github.io";
  const MARK = "finst_moved";
  const PREFIX = "FINST1-";
  /* [渡すときの短い名前, 端末での名前, 正しい値か] */
  const FIELDS = [
    ["i", "finst_id",       v => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v)],
    ["w", "finst_cpu_wins", v => /^[1-9]\d{0,6}$/.test(v)],
    ["k", "finst_skin",     v => /^[a-z]{2,12}$/.test(v)],
    ["d", "finst_deck",     v => ["easy", "hard", "tech"].includes(v)],
    ["s", "finst_sound",    v => ["all", "sfx", "off"].includes(v)],
    ["t", "finst_tut_done", v => v === "1"]
  ];

  function read(storage){
    const out = {};
    for(const [short, key, ok] of FIELDS){
      let v = null;
      try{ v = storage.getItem(key); }catch{}
      if(v !== null && ok(v)) out[short] = v;
    }
    return out;
  }
  const encode = record => PREFIX + btoa(JSON.stringify(record)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  /* 読めないコードは null。知らない項目とおかしな値は捨てる */
  function decode(code){
    const text = String(code || "").replace(/\s+/g, "");
    if(!text.startsWith(PREFIX) || text.length > 600) return null;
    let raw;
    try{ raw = JSON.parse(atob(text.slice(PREFIX.length).replace(/-/g, "+").replace(/_/g, "/"))); }catch{ return null; }
    if(!raw || typeof raw !== "object") return null;
    const out = {};
    for(const [short, , ok] of FIELDS) if(typeof raw[short] === "string" && ok(raw[short])) out[short] = raw[short];
    return Object.keys(out).length ? out : null;
  }

  /* 何度やっても勝利数は増えない（多い方を残す）。
     新しいURLで先に選んだ設定は変えない。IDは最初の1回だけ古い方に合わせる。
     保存できなければ false */
  function merge(storage, record){
    try{
      const first = storage.getItem(MARK) !== "1";
      for(const [short, key] of FIELDS){
        const v = record[short];
        if(v === undefined) continue;
        const now = storage.getItem(key);
        if(short === "w"){ if(Number(v) > (Number(now) || 0)) storage.setItem(key, v); }
        else if(short === "i"){ if(first || !now) storage.setItem(key, v); }
        else if(now === null) storage.setItem(key, v);
      }
      storage.setItem(MARK, "1");
      return storage.getItem(MARK) === "1";
    }catch{ return false; }
  }
  const moved = storage => { try{ return storage.getItem(MARK) === "1"; }catch{ return false; } };

  /* 行き先は決まった形だけを通す。ほかのサイトへは飛ばさない */
  function destination(page, search, room){
    const from = new URLSearchParams(search), to = new URLSearchParams();
    const go = from.get("go");
    if(page !== "effects" && ["cpu", "tutorial"].includes(go)) to.set("go", go);
    if(page === "effects") for(const k of ["stage", "skin"]) if(/^[a-z]{2,12}$/.test(from.get(k) || "")) to.set(k, from.get(k));
    const q = to.toString();
    const code = String(room || "").replace("#", "").trim().toUpperCase();
    return (page === "effects" ? "/effects" : "/") + (q ? "?" + q : "") +
           (page !== "effects" && /^[A-Z0-9]{6}$/.test(code) ? "#" + code : "");
  }

  /* 古いURLの側: 記録と行き先を付けた新しいURLを作る */
  function link(storage, page, search, hash, site = NEW_SITE){
    const record = read(storage), to = destination(page, search, hash);
    if(!Object.keys(record).length) return site + to;
    const p = new URLSearchParams({ d: encode(record), p: page === "effects" ? "effects" : "" });
    const u = new URL(to, site);
    if(u.search) p.set("q", u.search.slice(1));
    if(u.hash) p.set("r", u.hash.slice(1));
    return site + "/move#" + p;
  }
  /* 新しいURLの側: # の後ろを読む */
  function parse(hash){
    const p = new URLSearchParams(String(hash || "").replace(/^#/, ""));
    return { record: decode(p.get("d")), to: destination(p.get("p"), p.get("q") || "", p.get("r")) };
  }

  globalThis.FinstTransfer = { NEW_SITE, OLD_ORIGIN, read, encode, decode, merge, moved, destination, link, parse };
})();
