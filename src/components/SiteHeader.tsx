"use client";
import Image from "next/image";
import { PageLink } from "@/components/PageLink";
import { usePathname } from "next/navigation";

const routes = [
  ["/", "ホーム"],
  ["/cases", "設計を読む"],
  ["/exercises", "演習"],
];

export function SiteHeader() {
  const path = usePathname();
  return (
    <header className="site-head">
      <div className="shell head-row">
        <PageLink className="site-name" href="/">
          <Image src="/icon.png" width={34} height={34} alt="" unoptimized />
          設計道場
        </PageLink>
        <nav aria-label="主なページ">
          {routes.map(([url, name]) => (
            <PageLink
              key={url}
              href={url}
              aria-current={
                path === url ? "page" : url !== "/" && path.startsWith(url + "/") ? "location" : undefined
              }
            >
              {name}
            </PageLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
