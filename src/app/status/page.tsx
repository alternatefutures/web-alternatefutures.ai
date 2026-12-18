import Header from '@/components/Header'
import Footer from '@/components/Footer'
import StatusContent from '@/components/StatusContent'
import './status.css'

export const metadata = {
  title: 'System Status',
  description: 'Current subscription service health and aggregate activity for Alternate Futures.',
  alternates: { canonical: '/status' },
}

export default function StatusPage() {
  return (
    <div className="status-wrapper">
      <Header />
      <main id="main-content" tabIndex={-1} className="status-page">
        <div className="status-container">
          <h1 className="status-title">System Status</h1>
          <p className="status-subtitle">Current health of the Alternate Futures subscription service</p>
          <StatusContent />
        </div>
      </main>
      <Footer />
    </div>
  )
}
