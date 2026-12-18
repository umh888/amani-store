'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function SecretRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/secret-room');
  }, [router]);
  return (
    <div className="text-center py-16 text-slate-400 font-bold">جارِ فتح الغرفة السرية...</div>
  );
}
