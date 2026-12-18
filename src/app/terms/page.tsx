import PolicyPage, { contact, policyMetadata, websiteOperator } from '@/components/PolicyPage'

const title = 'Terms of Service'
export const metadata = policyMetadata('/terms', title,
  'Read the terms for the Alternate Futures website, consulting, software, AI workloads and cloud services, including ownership, billing and dispute resolution.')

export default function TermsPage() {
  return (
    <PolicyPage
      title={title}
      introduction={<p>
        These terms describe how you can use this website and what applies when you order a
        service that refers to them. Please read the <a href="#limits">limits of liability</a> and{' '}
        <a href="#disputes">dispute terms</a>, including when arbitration applies.
      </p>}
      topics={[
        { id: 'scope', title: 'Who we are and what applies', body: <>
          <p>{websiteOperator}, in Olympia, Washington, USA, operates this website. In these terms,
            “we” means the website operator or, for a service, the provider identified in the order
            or agreement you accept. “You” means the person using the site or the organization they
            have authority to represent.</p>
          <p>You may browse, read and link to our public pages for lawful purposes. Asking for
            information or a demo does not place an order or authorize a charge. See our{' '}
            <a href="/privacy">Privacy &amp; Cookie Notice</a> for how we handle your information.
            Analytics and marketing each have a separate, optional choice.</p>
          <p>Service terms apply when you accept them, including through an order, an electronic
            agreement or a sign-up step that clearly identifies these terms. You must have capacity
            and authority to enter the agreement. Save a copy for your records.</p>
          <p>A signed agreement, order, statement of work or separate product terms take priority
            on matters they specifically address. A data processing agreement controls the processing
            it covers. Publishing this page does not change the parties to an existing agreement
            or replace its terms.</p>
        </> },
        { id: 'services', title: 'Cloud services and consulting', body: <>
          <p>Our tools, including the command-line interface, can route AI, compute and storage
            workloads across cloud infrastructure and independent networks such as Akash, Filecoin,
            IPFS and Arweave. The selected provider can operate the hardware and determine network
            availability, pricing and storage persistence. Review provider terms, locations and
            access controls before deploying a workload.</p>
          <p>Product descriptions and examples are for planning. Your order identifies the services
            purchased and any performance commitments. For consulting, use the agreed statement of
            work for scope, deliverables, schedule, fees and ownership. Confirm changes with us in
            writing before relying on a new scope or delivery date.</p>
          <p>Links to other websites and services are provided for convenience. Their operators
            control the content and terms available there.</p>
        </> },
        { id: 'access', title: 'Accounts, wallets and access', body: <>
          <p>Give us accurate account information and limit access to authorized people. Keep
            passwords, tokens, wallet keys and recovery phrases secret. Check the network, amount
            and permissions before signing a transaction. We cannot reconstruct a lost private key
            or reverse a confirmed network transaction. Tell us promptly if you suspect misuse.</p>
          <p>Use the services only where legally permitted. Follow applicable export controls,
            sanctions and restrictions on end users and end uses. We may screen wallets or accounts
            and restrict access to comply with law. Contact us if you believe a restriction is in error.</p>
        </> },
        { id: 'fees', title: 'Prices, payments and refunds', body: <>
          <p>Check the rate, currency, billing interval, usage unit and any applicable taxes or
            network fees before ordering. You are responsible for agreed charges, including usage
            incurred by resources you authorize. Closing a browser or disconnecting a wallet may
            leave resources running. Stop them in the service and confirm their status.</p>
          <p>Where supported, cryptocurrency payments buy services. Network fees and exchange
            rates can vary. Payments for decentralized resources committed to a network are final
            and nonrefundable except as your order or applicable law provides. Contact us promptly
            about an incorrect charge with an invoice or transaction reference. Never send a private key.</p>
        </> },
        { id: 'use', title: 'Responsible use and AI', body: <>
          <p>Use only content, data and systems you have permission to use. You may not use the
            website or services to do any of the following.</p>
          <ul>
            <li>Distribute material involving child sexual abuse or exploitation, or facilitate
              trafficking, terrorism, illegal sales or fraud.</li>
            <li>Infringe intellectual property, privacy or other rights, impersonate others, or
              send unlawful unsolicited messages.</li>
            <li>Distribute malware, disrupt networks, bypass access limits or gain unauthorized
              access to accounts, infrastructure or data.</li>
          </ul>
          <p>These rules also apply to automated tools and AI agents. You are responsible for the
            permissions, inputs, outputs, costs and actions of agents you deploy. Limit their access,
            monitor their actions and check results before relying on them, particularly for decisions
            affecting other people.</p>
        </> },
        { id: 'ownership', title: 'Ownership and confidentiality', body: <>
          <p>You keep your rights in the software, data and other material you submit. You give
            us and the providers needed to carry out your instructions a limited, nonexclusive
            right to transmit, process, store and reproduce that material to deliver the services.
            You must have the rights and permissions needed for that use.</p>
          <p>We and our licensors retain our rights in the site, branding and service software.
            You may use our tools and documentation to access the services as agreed. Separate
            licenses, including open-source licenses, govern the components they cover.
            Nothing here limits rights the law gives you to quote or otherwise use material.</p>
          <p>Keep trade secrets, customer records and other confidential material out of public
            forms. Arrange a secure channel with us before sharing them. An agreed confidentiality
            agreement governs permitted uses, disclosure, return or destruction, and any continuing
            obligations after the engagement ends.</p>
          <p>To report infringement, email <a href="mailto:legal@alternatefutures.ai">legal@alternatefutures.ai</a>{' '}
            with your contact details, a description of the work, the location of the disputed
            material and your authority to act for the rights holder.</p>
        </> },
        { id: 'data', title: 'Protecting your workloads', body: <>
          <p>Choose appropriate providers, locations, encryption and backup arrangements.
            Check that the service and any required data processing agreement meet your needs
            before uploading personal or regulated information.</p>
          <p><strong>Some networks make data public or permanent.</strong> Copies may survive
            after you remove a deployment. Other data may disappear if storage expires or content
            is no longer pinned. Keep independent backups and avoid sending data to a network if
            you cannot meet your obligations there, including deletion requirements.</p>
        </> },
        { id: 'termination', title: 'Suspension and ending service', body: <>
          <p>You may stop using this site at any time. Follow the cancellation and export terms
            in your order for paid services. Before closing an account, export needed data and
            stop active resources. Charges already incurred remain due.</p>
          <p>We may restrict or end access for a breach, a threat to people or systems, or a legal
            requirement. We may act immediately when necessary. Where practicable and lawful, we
            will give notice and an opportunity to resolve the issue. Contact us to request review.</p>
        </> },
        { id: 'limits', title: 'Warranties and liability', body: <>
          <p>Except for express commitments in your agreement and rights protected by law,
            the site and services are provided “as is” and “as available.” To the extent allowed
            by law, we disclaim implied warranties of merchantability, fitness for a particular
            purpose and noninfringement.</p>
          <p>We cannot guarantee uninterrupted operation or recovery of data. To the extent
            permitted by law, we are not responsible for independent network outages, slashing
            penalties, loss of decentralized storage or market price changes outside our control.</p>
          <p><strong>Where permitted by law, our total liability under these terms is limited to
            the amount you paid us for the services in the three months preceding the claim.</strong>{' '}
            This limit does not override a different limit in your agreement or any obligation
            or remedy that cannot legally be excluded or limited.</p>
          <p>To the extent permitted by law, business customers agree to defend and reimburse us,
            our officers and employees for third-party claims, damages and reasonable legal costs
            arising from their breach or unlawful use, including the actions of their agents. This
            does not cover our own wrongdoing. We will give prompt notice and reasonable cooperation.</p>
        </> },
        { id: 'disputes', title: 'Resolving disputes', body: <>
          <p>Contact us first if you can so we can try to resolve the issue. This does not
            shorten a legal deadline or prevent you from contacting a court or regulator.</p>
          <p><strong>Binding arbitration for U.S. service agreements.</strong> If you are a U.S.
            customer who expressly accepted these terms for a service, either party may require
            binding arbitration of a service dispute under the applicable rules of the{' '}
            <a href="https://www.adr.org/">American Arbitration Association</a> in King County,
            Washington, unless applicable law, those rules or your agreement provide otherwise.
            An arbitrator decides the dispute instead of a judge or jury. Either party may bring
            eligible claims in small claims court.</p>
          <p>For other customers, the governing law and forum follow the applicable service
            agreement or, where it is silent, applicable law. Existing agreements that select
            Armenian law and the courts of Yerevan retain that choice, subject to mandatory law.</p>
          <p>Browsing this site or sending an inquiry alone does not constitute consent to
            arbitration. These terms preserve mandatory consumer protections, privacy rights and
            rights to bring claims in a local court where the law guarantees them.</p>
        </> },
        { id: 'contact', title: 'Changes and contact', body: <>
          <p>We will post revisions here with a new date. For material service changes, we
            will give notice and seek acceptance as required by the agreement and applicable
            law. Changes do not apply retroactively to existing disputes.</p>
          <p>For questions, billing issues, access concerns or an accessible copy, contact{' '}
            {websiteOperator}, Olympia, Washington, USA, at <a href={'mailto:' + contact}>{contact}</a>.</p>
        </> },
      ]}
    />
  )
}
