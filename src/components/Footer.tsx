import './Footer.css'
import { FaDiscord, FaLinkedin, FaXTwitter } from 'react-icons/fa6'

interface FooterProps {
  variant?: 'cream' | 'blue' | 'peach' | 'orange'
}

export default function Footer({ variant = 'cream' }: FooterProps) {
  return (
    <footer className={`footer footer-${variant}`}>
      <div className="footer-content">
        <p className="copyright">© {new Date().getFullYear()} Alternate Futures</p>
        <nav className="footer-links" aria-label="Footer">
          <a href="/privacy">Privacy Policy</a>
          <a href="/privacy#privacy-choices">Privacy choices</a>
          <a href="/terms">Terms of Service</a>
          <a href="/accessibility">Accessibility</a>
          <a href="https://answerready.alternatefutures.ai/">AnswerReady</a>
        </nav>
        <nav className="social-links" aria-label="Social media">
          <a href="https://www.linkedin.com/company/alternate-futures-ai" className="social-link" aria-label="LinkedIn">
            <FaLinkedin aria-hidden="true" />
          </a>
          <a href="https://discord.gg/YW6zZfZZUU" className="social-link" aria-label="Discord">
            <FaDiscord aria-hidden="true" />
          </a>
          <a href="https://x.com/AltFuturesAI" className="social-link" aria-label="Twitter/X">
            <FaXTwitter aria-hidden="true" />
          </a>
        </nav>
      </div>
    </footer>
  )
}
