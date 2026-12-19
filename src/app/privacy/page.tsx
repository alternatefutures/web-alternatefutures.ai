import AnalyticsPrivacyControls from '@/components/AnalyticsPrivacyControls'
import PolicyPage, { contact, policyMetadata, websiteOperator } from '@/components/PolicyPage'
import { publicationName } from '../blog/publication'

const title = 'Privacy & Cookie Notice'
export const metadata = policyMetadata('/privacy', title,
  'Control optional analytics, learn how Alternate Futures handles website and contact data, and exercise your privacy rights.')

const privacyEmail = <a href={'mailto:' + contact + '?subject=Privacy%20request'}>{contact}</a>

export default function PrivacyPage() {
  return (
    <PolicyPage
      title={title}
      introduction={<p>
        You can browse without analytics and contact us without joining a mailing list.
        Change your <a href="#privacy-choices">cookie settings</a> here or{' '}
        <a href="#rights">make a privacy request</a>.
      </p>}
      topics={[
        { id: 'privacy-choices', title: 'Cookie settings', body: <>
          <p>Google Analytics is optional and off by default. If you accept, Google receives information
            about visits to public pages so we can see which pages people use. You can withdraw
            consent below at any time. Declining has no effect on access to the site.</p>
          <AnalyticsPrivacyControls />
          <noscript>JavaScript is disabled. Google Analytics cannot run. You can clear previously saved cookies in your browser.</noscript>
          <p>Settings apply to this browser on this hostname. If you switch devices, use another
            browser, visit the other version of our domain (with or without www), or clear cookies,
            you may need to choose again. Withdrawal stops future measurement and requests deletion
            of the analytics cookies here. It does not undo earlier lawful processing.</p>
        </> },
        { id: 'controller', title: 'Who handles your data', body: <>
          <p>{websiteOperator}, in Olympia, Washington, USA, is the controller for this website.
            You can reach us at {privacyEmail}.</p>
          <p>This notice covers alternatefutures.ai and www.alternatefutures.ai, including inquiries
            through these pages. Separate services, including the cloud console, have their own data
            practices. When we handle a customer’s workload on their instructions, the customer’s
            agreement and applicable data processing terms govern that work.</p>
        </> },
        { id: 'uses', title: 'Information we use and why', body: <>
          <p>We receive information from you and from your browser. Where the General Data Protection
            Regulation (GDPR) applies, these are the purposes and legal bases for processing it.</p>
          <h3>Delivering and protecting the website</h3>
          <p>Web servers and network providers receive your IP address, browser details, request time,
            requested address and response status. We use these details to serve pages, diagnose
            problems and prevent abuse. Our legal basis is our legitimate interest in providing a
            reliable and secure website.</p>
          <h3>Answering inquiries and arranging demos</h3>
          <p>The form needs your email address so we can reply. Your name and message are optional.
            We receive the type of request and your marketing choice with it. Please leave out passwords,
            private keys, medical information and confidential customer data.</p>
          <p>We use this information to acknowledge and answer your request. We rely on our legitimate
            interest in handling inquiries or, if you ask us to take steps toward a contract with you,
            on those steps or performance of the contract.</p>
          <h3>Searching {publicationName}</h3>
          <p>The website receives search words and filters in the requested address. We use them
            to find and display articles based on our legitimate interest in providing a searchable
            archive. Searches can appear in your browser history and request logs. Avoid putting
            personal or confidential information in a search. We exclude search results from analytics.</p>
          <h3>Signing in</h3>
          <p>Our staff sign-in service uses an email address, a verification code and session tokens
            to authenticate authorized users. Our legitimate interest is in controlling access to the
            administration area and protecting information held there.</p>
          <h3>Meeting legal duties</h3>
          <p>We handle privacy requests and keep records needed to meet applicable legal obligations.
            We may also preserve relevant records when necessary for our legitimate interest in
            establishing, exercising or defending legal claims.</p>
        </> },
        { id: 'marketing', title: 'Email and marketing', body: <>
          <p>We use consent for marketing emails. The optional checkbox is separate from your
            request and from website analytics. Leaving it blank does not change an earlier
            subscription. We record the choice, its source and time, and the wording of any opt-in.</p>
          <p>If you sign up for <a href="/blog#subscribe">{publicationName}</a>, we use your email address to send a confirmation request.
            Reply “Subscribe” to confirm with our team. We use that reply as a record of consent.
            You can also read the <a href="/blog/rss.xml">RSS feed</a> without subscribing by email.</p>
          <p><strong>You can object to direct marketing at any time.</strong> Use the unsubscribe
            link in a marketing email or <a href={'mailto:' + contact + '?subject=Unsubscribe'}>email
            us to unsubscribe</a>. We will stop sending marketing to that address. You can still
            receive replies and essential messages about services you use.</p>
        </> },
        { id: 'cookies', title: 'Cookies and analytics', body: <>
          <h3>Remembering your choice</h3>
          <p>The first-party cookie <code>af-analytics-consent-v3</code> stores your decision,
            the notice version and the time you chose for up to 180 days. We use it to respect your
            preference and record your consent or refusal. It serves our legitimate interest in
            remembering your choice and meeting our accountability obligations.</p>
          <h3>Optional measurement</h3>
          <p>With consent, Google Analytics 4 can receive your browser’s network address, page
            details, cookie identifiers, device and browser characteristics and interaction data.
            Reports can include approximate location, pages viewed and session activity. Our page
            view code omits the URL query, fragment and referring address. We disable advertising
            storage, Google Signals and advertising personalization.</p>
          <p>Google’s <code>_ga</code> and <code>_ga_*</code> cookies distinguish visitors and
            sessions. We limit them to the remaining part of the 180-day choice period. We exclude
            privacy, accessibility, sign-in and admin pages from analytics. See{' '}
            <a href="https://policies.google.com/technologies/partner-sites">how Google handles information from partner sites</a>.</p>
          <h3>Essential sign-in cookies</h3>
          <p>After an authorized sign-in, <code>af_access_token</code> lasts up to 15 minutes
            and <code>af_refresh_token</code> up to seven days per issue. These first-party cookies
            keep the session secure. Visitors can read the public pages without signing in.</p>
        </> },
        { id: 'recipients', title: 'Recipients and transfers', body: <>
          <p>Authorized team members can read the messages they handle. We use hosting, network
            and security providers for site delivery, Resend and our mailbox providers for
            email, and Google for optional analytics. We may provide information to authorities
            where legally required or to professional advisers to resolve a claim.</p>
          <p>We operate in the United States. Providers may process data there or in other
            countries. For transfers from the European Economic Area that require safeguards,
            applicable mechanisms include a European Commission adequacy decision covering
            the recipient or appropriate safeguards such as the Commission’s standard contractual
            clauses and any necessary additional measures. Contact {privacyEmail} for details
            of the countries and protections applicable to your data or to request a copy.</p>
          <p>If you follow a link to another website, its operator receives your request and
            applies its own privacy notice. Your choice here does not authorize analytics there.</p>
        </> },
        { id: 'retention', title: 'How long we keep data', body: <>
          <ul>
            <li><strong>Delivery and security logs.</strong> We keep logs for troubleshooting
              and security investigations, including the time needed to resolve an incident.</li>
            <li><strong>Correspondence.</strong> We keep messages while handling your request and
              related follow-up. If you become a customer we may need related business records
              for the contract, tax requirements or the applicable period for legal claims.</li>
            <li><strong>Marketing.</strong> We retain the subscription while it is active. After
              withdrawal we may keep the minimum record of the choice and a suppression entry
              to respect the opt-out and demonstrate compliance.</li>
            <li><strong>Analytics.</strong> Our retention schedule calls for two months for event data
              and 14 months for user data in Google Analytics. Aggregated reports may remain
              available longer. These reporting periods are separate from the cookie lifetimes above.</li>
          </ul>
        </> },
        { id: 'rights', title: 'Your rights and requests', body: <>
          <p>Email {privacyEmail} with the request and enough information to locate your records.
            If we reasonably doubt your identity we may ask for limited verification. Please do
            not send identity documents with the initial message.</p>
          <p>Where the GDPR applies, you can ask for access and a copy, correction, erasure
            or restriction. For automated processing based on your consent or a contract,
            you can request the data you provided in a portable format. Some rights have legal limits.</p>
          <p><strong>You can object to processing based on legitimate interests</strong> for reasons
            related to your situation. You can always object to direct marketing. You may withdraw
            consent separately for <a href="#marketing">marketing</a> and <a href="#privacy-choices">analytics</a>.
            We do not use website data to make solely automated decisions with legal or similarly
            significant effects on you.</p>
          <p>We respond to GDPR requests without undue delay and within one month. If the volume
            or complexity of requests requires up to two more months, we will explain why within
            the first month. If we cannot act, we will explain the reason and your options.</p>
          <p>You may complain directly to a supervisory authority where you live, work or believe
            an infringement occurred. The European Data Protection Board lists{' '}
            <a href="https://www.edpb.europa.eu/about-edpb/about-edpb/members_en">national data protection authorities</a>.
            You may also seek a judicial remedy.</p>
        </> },
        { id: 'changes', title: 'Notice updates', body: <p>
          We update the date on this page and describe changes in our{' '}
          <a href="https://github.com/alternatefutures/web-alternatefutures.ai/blob/main/CHANGELOG.md">change log</a>.
          We will give notice of material changes and seek a new choice before using optional
          analytics for a materially different purpose.
        </p> },
      ]}
    />
  )
}
