import type { Metadata } from 'next'
import Homepage from '@/components/homepage/Homepage'
import { cloudDescription, homepageQuestions } from '@/components/homepage/content'
import './homepage.css'

const SITE_URL = 'https://www.alternatefutures.ai'

const title = 'Distributed AI Infrastructure, GPU & CPU Cloud'
const description = 'Deploy AI agents, models, and applications across GPU, CPU, and storage providers with Alternate Clouds, the hybrid-cloud platform from Alternate Futures.'
const socialTitle = `${title} | Alternate Futures`
const socialImage = {
  url: '/og-image-alternate-clouds.png',
  width: 1200,
  height: 630,
  alt: 'Alternate Clouds by Alternate Futures',
}

export const metadata: Metadata = {
  title: { absolute: socialTitle },
  description,
  alternates: { canonical: SITE_URL },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'Alternate Futures',
    url: SITE_URL,
    title: socialTitle,
    description,
    images: [socialImage],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@AltFuturesAI',
    title: socialTitle,
    description,
    images: [socialImage],
  },
}

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'Alternate Futures',
      url: SITE_URL,
      logo: `${SITE_URL}/assets/logo.svg`,
      sameAs: [
        'https://www.linkedin.com/company/alternate-futures-ai',
        'https://x.com/AltFuturesAI',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: 'Alternate Futures',
      publisher: { '@id': `${SITE_URL}/#organization` },
      inLanguage: 'en-US',
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE_URL}/#webpage`,
      url: SITE_URL,
      name: socialTitle,
      description,
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${SITE_URL}/#alternate-clouds` },
      mainEntity: homepageQuestions.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer },
      })),
    },
    {
      '@type': 'Service',
      '@id': `${SITE_URL}/#alternate-clouds`,
      name: 'Alternate Clouds',
      serviceType: 'Distributed cloud computing and AI infrastructure',
      url: `${SITE_URL}/products/clouds`,
      provider: { '@id': `${SITE_URL}/#organization` },
      description: cloudDescription,
    },
  ],
}

export default function LandingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />
      <Homepage />
    </>
  )
}
