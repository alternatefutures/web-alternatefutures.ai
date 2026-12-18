import PolicyPage, { contact, policyMetadata } from '@/components/PolicyPage'

const title = 'Accessibility'
export const metadata = policyMetadata('/accessibility', title,
  'Find keyboard and motion controls on the Alternate Futures website, report a barrier or request an accessible format.')

export default function AccessibilityPage() {
  return (
    <PolicyPage
      title={title}
      introduction={<p>
        If part of this site is hard to use, <a href="#help">tell us what you need</a>.
        We can help you get information or contact the team by email.
      </p>}
      topics={[
        { id: 'help', title: 'Get help or report a barrier', body: <>
          <p>Email <a href={'mailto:' + contact + '?subject=Website%20accessibility'}>{contact}</a>.
            Include the page address, what you were trying to do and the format or help you prefer.
            If useful, you can also include your browser or assistive technology.</p>
          <p>You do not need to disclose a disability or send medical details. We use your message
            to respond and investigate the issue, as described in our <a href="/privacy">privacy notice</a>.</p>
        </> },
        { id: 'navigation', title: 'Use the keyboard', body: <>
          <p>Press Tab to move forward or Shift and Tab to go back. The skip link takes you
            past the main navigation. Press Enter to follow links and Enter or Space to activate buttons.</p>
          <p>Use Escape to close the homepage menu or contact form. You can also contact us by
            email without opening a form. Change <a href="/privacy#privacy-choices">optional analytics</a> at any time.</p>
        </> },
        { id: 'motion', title: 'Reduce movement', body: <p>
          Use the Pause animations button near the top of the <a href="/">homepage</a> to stop
          decorative motion and read the scrolling stories as ordinary sections. You can also
          turn on reduced motion in your device’s accessibility settings before visiting the site.
        </p> },
        { id: 'standard', title: 'Our accessibility goal', body: <p>
          We aim to meet the <a href="https://www.w3.org/TR/WCAG22/">Web Content Accessibility Guidelines
          2.2</a> at Level AA for our public website. We are still evaluating pages and
          assistive technology combinations. Linked services and documents may work differently.
          If a link or document creates a barrier, we can help you find another way to access the information.
        </p> },
      ]}
    />
  )
}
