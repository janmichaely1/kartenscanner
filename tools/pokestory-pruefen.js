// Prüft alle Pokestory-Szenen (Platzhalter, Bedingungen, Wirkungen, freie Antworten): node tools/pokestory-pruefen.js
const P=require('../pokestory.js'),D=P.D;
let fehler=0;const f=(s,m)=>{fehler++;if(fehler<60)console.log(s.id+': '+m)};
const slots=/\{([^{}|]+)\}/g, okS=/^(N|O|Z|ALT|[AVGH](\.(er|Er|ihn|ihm|sein|Sein|der|Der|den|dem|ein|einen|amt|titel|ort|merk|mon|montut|mensch))?|(W|W2)|(P|B|F)(\.(tut|spur|fund|zeichen))?|D(\.(dem|es|Es|ihm))?|X\.(satz|folge|zeichen|ende|name))$/;
const okE=/^([AVGH][+-]\d|(mut|gnade|list)[+-]\d|s[+-]\d+|i-|i[+-].+|f:.+|wf:.+|(spur|uhr)[+-]\d|[bv][+-]\d|alle[+-]\d|k:[PBGVF]!?|F:(dank|schuld|rache|geheim)(:[AVGH])?|tot:[AVGH]|q[+-]?\d|h|hh|p\+|B\+|p~|p!|bad|gefahr|stirbt|gerettet|vorbei|wandel|zurueck|fadenweg)$/;
const okC=/^!?(licht|wasser|natur|geist|kraft|list|heil|klang|jagd|i:\w+|f:\w+|wf:\w+|spur\d|uhr\d|team\d|nr\d|s\d+|b\d|(mut|gnade|list)\d|w[12]|[AVGH][+-]|platz|verletzt|sieg|nied|wild|gef|vorn|hinten|tote)$/;
const ids=new Set();let w=[],wo=0;const flags={},needF={};
for(const s of P.SZENEN){ if(ids.has(s.id))f(s,'doppelt');ids.add(s.id);
 const alle=[...s.t,...s.o.flatMap(o=>[o.l,...o.r.flatMap(r=>[r.t,...r.m.map(m=>m.t)])])];
 for(const t of alle){for(const m of t.matchAll(slots))if(!okS.test(m[1]))f(s,'Slot '+m[0]); if((t.match(/„/g)||[]).length!==(t.match(/“/g)||[]).length)f(s,'Anführung: '+t.slice(0,80)); if(/\[[^\]]*\]|\s\s|(^|\s)[<>]/.test(t))f(s,'Rest: '+t.slice(-60)); if(/\{[AVGHBPWFD][^}]*\}s\b/.test(t))f(s,'Genitiv '+t.slice(0,80));}
 for(const c of [...s.if,...s.o.flatMap(o=>o.need)])if(!okC.test(c))f(s,'Bedingung '+c);
 for(const o of s.o){ if(!o.r.length&&s.k!=='zwischen')f(s,'ohne Ergebnis '+o.l); if(o.risk&&o.r.length<2)f(s,'Wagnis'); if(!o.risk&&o.r.length>1)f(s,'2 Ergebnisse'); for(const r of o.r)for(const e of r.e){ if(!okE.test(e))f(s,'Wirkung '+e); const it=/^i\+(.+)$/.exec(e); if(it&&!D.beutel[it[1]])f(s,'Ding '+it[1]); if(e==='i-'&&!o.need.some(x=>x.startsWith('i:')))f(s,'i- ohne i:');} for(const c of o.need){const it=/^i:(.+)$/.exec(c);if(it&&!D.beutel[it[1]])f(s,'Ding '+it[1]);}}
 for(const o of s.o){ if(!/^(Du |„)/.test(o.l)||!/[.!?]“?$/.test(o.l))f(s,'Antwort ist kein ganzer Satz: '+o.l); for(const r of o.r)if(!/[.!?]“?$/.test(r.t))f(s,'Ergebnis ohne Satzende: '+r.t.slice(-40)); }
 const frei=s.o.filter(o=>!o.need.length).length; if(!['zwischen','auftakt','wechsel'].includes(s.k)&&frei<2)f(s,'nur '+frei+' freie Antworten');
 if(!D.kapitel[s.k]&&s.a)f(s,'Akt ohne Kapitel');
 w.push(s.t.join(' ').split(/\s+/).length);
}
for(const k in D.kapitel)for(let a=1;a<=6;a++){const n=P.SZENEN.filter(s=>s.k===k&&s.a===a).length;if(n!==(a===2?4:2))console.log('!!',k,a,n)}
const art={};P.SZENEN.forEach(s=>art[s.k]=(art[s.k]||0)+1);
// Lesefluss: im Mittel 15 bis 20 Wörter je Satz, kaum Stummelsätze
const L=P.SZENEN.flatMap(s=>[...s.t,...s.o.flatMap(o=>[o.l,...o.r.map(r=>r.t)])]).flatMap(t=>t.split(/(?<=[.!?]“?)\s+/)).map(q=>q.split(/\s+/).length).sort((a,b)=>a-b),kurz=L.filter(n=>n<5).length/L.length;
console.log('Wörter je Satz',L[L.length>>1],'Sätze unter 5 Wörtern',(kurz*100).toFixed(1)+' %');if(L[L.length>>1]<13||kurz>.05){fehler++;console.log('!! Lesefluss');}
w.sort((a,b)=>a-b);console.log('Szenen',P.SZENEN.length,JSON.stringify(art));console.log('Wörter Median',w[w.length>>1],'min',w[0],'max',w[w.length-1],'Fehler',fehler);
process.exit(fehler ? 1 : 0);
