"use client";

import Image from "next/image";
import { useState } from "react";

export function BoardCover({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  if (!src || !/^https:\/\/images\.igdb\.com\/igdb\/image\/upload\/t_cover_big\/[a-zA-Z0-9_-]+\.jpg$/.test(src) || failed) {
    return <div className="cover-placeholder" role="img" aria-label="Cover unavailable"><span aria-hidden="true">&#9635;</span></div>;
  }
  return <Image src={src} alt="" width={240} height={360} unoptimized className="board-cover" onError={() => setFailed(true)} />;
}
