import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { StickyCta } from "@/components/site/sticky-cta";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="site">
      <SiteHeader />
      {children}
      <SiteFooter />
      <StickyCta />
    </div>
  );
}
