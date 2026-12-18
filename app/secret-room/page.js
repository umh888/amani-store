'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useStore } from '../../lib/store';

export default function SecretRoomPage() {
  const { secretRoom } = useStore();
  const [code, setCode] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [err, setErr] = useState('');

  const tryCode = (e) => {
    e.preventDefault();
    if (code.trim().toUpperCase() === secretRoom.code.trim().toUpperCase()) {
      setUnlocked(true);
      setErr('');
    } else {
      setErr('الكود مش صحيح — الكود بينزل بستوري الإنستغرام بس 🤫');
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 pt-8">
      <div className="bg-slate-800 rounded-[2rem] p-8 text-center text-white shadow-sm">
        <div className="text-5xl mb-3">🔒</div>
        <h1 className="text-2xl font-black">الغرفة السرية</h1>
        <p className="text-slate-300 mt-2 leading-relaxed">في غرفة سرية... كودها بس بستوري الإنستغرام 🤫<br />تابعينا واكتشفي العروض المخفية</p>
        {!unlocked ? (
          <form onSubmit={tryCode} className="mt-6 flex gap-2 max-w-sm mx-auto">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="اكتبي الكود"
              dir="ltr"
              className="grow px-4 py-3 rounded-full bg-white/10 border border-white/20 text-white placeholder:text-slate-400 outline-none text-center font-bold tracking-widest"
            />
            <button type="submit" className="bg-sky-500 hover:bg-sky-600 font-bold px-6 rounded-full">افتحي 🔓</button>
          </form>
        ) : (
          <div className="mt-6 bg-white/10 rounded-3xl p-5 text-right fade-up">
            <h2 className="font-black text-lg mb-2">{secretRoom.title}</h2>
            <p className="text-slate-300 text-sm mb-3">{secretRoom.description}</p>
            {secretRoom.offers.filter((o) => o.active).map((o) => (
              <div key={o.id} className="bg-sky-500/20 border border-sky-400/30 rounded-2xl p-3 text-sm mb-2">🎁 {o.text}</div>
            ))}
            <Link href="/shop" className="inline-block mt-3 bg-sky-500 hover:bg-sky-600 font-bold px-6 py-2.5 rounded-full text-sm">تسوّقي بالعروض</Link>
          </div>
        )}
        {err && <p className="mt-3 text-rose-300 text-sm font-bold">{err}</p>}
      </div>
    </div>
  );
}
