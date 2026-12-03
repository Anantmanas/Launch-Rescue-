import { MarketingHeader } from "@/components/layout/marketing-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Hero } from "@/components/landing/hero";
import { SupportedBuilders } from "@/components/landing/supported-builders";
import { HowItWorks } from "@/components/landing/how-it-works";
import { AccessMethods } from "@/components/landing/access-methods";
import { Pricing } from "@/components/landing/pricing";
import { Faq } from "@/components/landing/faq";
import { PageTransition } from "@/components/motion/page-transition";
import { ScrollProgress } from "@/components/motion/scroll-progress";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-surface">
      <ScrollProgress />
      <MarketingHeader />
      <PageTransition>
        <main>
          <Hero />
          <SupportedBuilders />
          <HowItWorks />
          <AccessMethods />
          <Pricing />
          <Faq />
        </main>
      </PageTransition>
      <SiteFooter />
    </div>
  );
}
