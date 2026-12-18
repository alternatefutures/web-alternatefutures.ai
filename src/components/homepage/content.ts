export const cloudsUrl = 'https://clouds.alternatefutures.ai'
export const docsUrl = 'https://docs.alternatefutures.ai'
export const educationUrl = 'https://education.alternatefutures.ai'
export const trackerUrl = 'https://suedatacenters.org/guides/data-center-moratoriums-tracker'

export const values = [
  {
    id: 'affordability',
    label: 'Affordability',
    lead: 'Pay for compute,',
    emphasis: 'not overhead.',
    body: 'Our distributed network puts existing compute capacity to work, helping lower infrastructure costs while keeping the same deployment tools.',
    proof: 'Flexible compute capacity',
  },
  {
    id: 'scalability',
    label: 'Scalability',
    lead: 'Deploy anywhere,',
    emphasis: 'from anywhere.',
    body: 'Ship from the dashboard, the command line or an AI agent. Clouds puts each workload where it fits best.',
    proof: 'One CLI and API',
  },
  {
    id: 'trustworthiness',
    label: 'Trustworthiness',
    lead: 'Your data is your moat.',
    emphasis: 'Keep it.',
    body: 'Run open models where you choose, with confidential compute available. Your weights, your keys, your jurisdiction.',
    proof: 'Confidential compute available',
  },
  {
    id: 'sustainability',
    label: 'Sustainability',
    lead: 'The greenest data center',
    emphasis: 'is one we don’t build.',
    body: 'We put idle, powered-on compute to work before anyone builds new capacity.',
    proof: 'Existing capacity first',
  },
]

export const products = [
  {
    label: 'AF Platform',
    title: 'Clouds',
    question: 'Happy with your infrastructure but need more scale?',
    deployment: 'Software only. Installs on Kubernetes.',
    benefits: 'Connect to the Clouds network to buy or sell compute. Standardize AI deployments and operations across distributed networks.',
    href: '/products/clouds',
  },
  {
    label: 'AF Mobile Hardware',
    title: 'Pods',
    question: 'Need more control over your compute and data?',
    deployment: 'A privately owned AI compute room, delivered in a shipping container.',
    benefits: 'Add dedicated capacity where your workloads and data need to run.',
  },
  {
    label: 'AF Modular Hardware',
    title: 'Community Compute',
    question: 'Need a new way to earn from vacant commercial space?',
    deployment: 'Linked pods or a classic server-room setup.',
    benefits: 'Bring compute to local businesses and align new capacity with municipal economic development goals.',
    href: '#community-compute',
  },
]

export const audiences = [
  ['For founders & owners', 'Extend your runway and keep control of your stack and intellectual property.'],
  ['For revenue leaders', 'Ship AI features faster and protect margins as usage grows.'],
  ['For builders', 'Deploy through familiar APIs, a CLI or a dashboard.'],
  ['For security & risk teams', 'Choose where workloads run and keep visibility into your infrastructure.'],
]

export const industries = [
  ['Fintech', 'Run inference closer to sensitive data for risk, fraud and advisory workflows.'],
  ['AI-native startups', 'Scale agent and model deployments from prototype to production.'],
  ['Local & state government', 'Choose infrastructure that keeps public data in the required jurisdiction.'],
  ['Commercial real estate', 'Put available space to work as local compute capacity.'],
  ['Service providers', 'Offer AI infrastructure to the clients you already support.'],
  ['Strategic partners', 'Help build the network as an operator or integrator.'],
]

export const stateRows = [
  'AK -- -- -- -- -- -- -- -- -- ME',
  '-- -- -- -- -- -- -- -- -- VT NH',
  'WA ID MT ND MN IL WI MI NY RI MA',
  'OR NV WY SD IA IN OH PA NJ CT',
  'CA UT CO NE MO KY WV VA MD DE',
  '-- AZ NM KS AR TN NC SC',
  '-- -- -- OK LA MS AL GA',
  'HI -- -- TX -- -- -- -- FL',
]

export const cloudDescription = 'Alternate Clouds is a hybrid-cloud platform for deploying AI agents, models, websites, applications, and services through one dashboard, CLI, and API.'

export const homepageQuestions = [
  {
    question: 'What is Alternate Clouds?',
    answer: cloudDescription,
  },
  {
    question: 'What can I deploy on Alternate Clouds?',
    answer: 'You can deploy AI agents, model services, web applications, APIs, workers, static sites, and private services from a template or your own containerized project.',
  },
  {
    question: 'What infrastructure does Alternate Clouds support?',
    answer: 'Alternate Clouds supports CPU and GPU compute, storage, and networking across a mix of distributed cloud and infrastructure providers. Available resources depend on the provider and deployment.',
  },
  {
    question: 'How do I start a deployment?',
    answer: 'Choose a template or connect your project in the Alternate Clouds dashboard. You can also deploy through the CLI or API using the same platform.',
  },
]
