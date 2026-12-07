import { AudienceSection, CTASection, FeaturesSection, HeroSection, HowItWorksSection, PricingSection, ProductShowcase } from '@/features/marketing/components/MarketingSections'

export default function LandingPage() {
  return <main className="marketing-main"><HeroSection /><AudienceSection /><FeaturesSection /><ProductShowcase /><HowItWorksSection /><PricingSection /><CTASection /></main>
}
