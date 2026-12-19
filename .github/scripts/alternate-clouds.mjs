// This runs from protected main, including on workflow_run. Never load PR code here.
import { join } from 'node:path'
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

const imageRepo = 'ghcr.io/alternatefutures/web-alternatefutures.ai'
const productionHosts = ['www.alternatefutures.ai', 'alternatefutures.ai']
const previewPolicy = { maxBudgetUsd: 1, runtimeMinutes: 120 }
const serviceFields = 'id name slug hostnames dockerImage containerPort envVars{key} activeAkashDeployment{id status image}'
const deploymentFields = 'id serviceId status image parentDeploymentId deployedAt policy{maxBudgetUsd runtimeMinutes expiresAt}'
function check(ok, message) { if (!ok) throw new Error(message) }

export async function graphql(query, variables) {
  const { AF_TOKEN, AF_ORG_ID, AF_PROJECT_ID } = process.env
  check(AF_TOKEN && AF_ORG_ID, 'Configure the Alternate Clouds token and organization')
  const res = await fetch('https://api.alternatefutures.ai/graphql', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(60000),
    headers: { 'Content-Type':'application/json', Authorization: 'Bearer ' + AF_TOKEN, 'X-Organization-Id': AF_ORG_ID, 'X-Project-Id': AF_PROJECT_ID },
    body: JSON.stringify({query, variables})
  })
  check(res.ok, 'Alternate Clouds returned HTTP ' + res.status)
  const result = await res.json()
  if (result.errors?.length || !result.data) {
    const code = String(result.errors?.[0]?.extensions?.code ?? 'GRAPHQL_ERROR').replace(/[^A-Z_0-9]/g, '')
    throw new Error('Alternate Clouds API rejected the operation (' + code + ')')
  }
  return result.data
}

export async function smoke(host, tree, read = fetch) {
  for (const path of ['/af-release.txt', '/', '/blog', '/blog/rss.xml']) {
    const response = await read('https://' + host + path + '?release=' + tree, {
      signal: AbortSignal.timeout(20000), redirect: 'manual', cache: 'no-store',
    })
    check(response.status === 200, host + path + ' HTTP ' + response.status)
    const body = await response.text()
    const noIndex = /\bnoindex\b/i.test(response.headers?.get('x-robots-tag') ?? '')
    if (host.startsWith('af-web-review-')) check(noIndex, 'Preview requires noindex')
    else check(!noIndex, 'Production must remain indexable')
    const valid = path === '/af-release.txt' ? body.trim() === tree
      : path === '/blog/rss.xml' ? /<rss\b/.test(body) && body.includes('<item>')
      : /<h1\b/i.test(body) && /Alternate Futures/i.test(body)
    check(valid, 'Unexpected response from ' + host + path)
  }
}

export async function release({env=process.env, api=graphql, probe=smoke, wait=delay, receipt, onVerified} = {}) {
  const { AF_SERVICE_ID: productionId, AF_PROJECT_ID: projectId, MODE, IMAGE_DIGEST, TREE } = env
  check(projectId && productionId && /^[0-9a-f]{40}$/.test(TREE) &&
    /^sha256:[0-9a-f]{64}$/.test(IMAGE_DIGEST), 'Missing project, production service, source tree or immutable image digest')
  check(['preview','promote'].includes(MODE), 'Expected preview or promote')
  check(env.AF_ORG_ID === 'MJ2XOZuDV31PX55QFth9D' && projectId === 'cmuga33bi7zwdcp1sw31e14c7' &&
    productionId === 'cmugajvw581bocp1soeef4vq1', 'Expected the Alternate Futures website project')
  const {project} = await api('query Project($id:ID!){project(id:$id){id organizationId}}',{id:projectId})
  check(project?.id === projectId && project.organizationId === env.AF_ORG_ID, 'Project organization mismatch')
  const promote = MODE === 'promote'
  if (promote) check(receipt?.tree === TREE && receipt.imageDigest === IMAGE_DIGEST &&
    receipt.serviceId && receipt.deploymentId, 'Missing or mismatched preview receipt')
  let image = imageRepo + '@' + IMAGE_DIGEST
  const name = 'af-web-review-' + TREE.slice(0,16)
  const registry = async () => (await api('query Registry($projectId:ID!){serviceRegistry(projectId:$projectId){' + serviceFields + '}}', {projectId})).serviceRegistry
  const services = await registry()
  const live = services.find(s => s.id === productionId)
  check(live && live.slug === 'alternate-futures-website' && productionHosts.every(h => live.hostnames.includes(h)), 'Website service or project mismatch')
  check(live.containerPort === 3000 && live.activeAkashDeployment?.status === 'ACTIVE', 'Website is not ready for a release')
  const previews = services.filter(s => s.name === name)
  check(previews.length <= 1, 'Ambiguous preview slot')
  let preview = previews[0]
  if (!preview && !promote) {
    check(env.AF_PREVIEWS_ENABLED === 'true', 'Preview billing is disabled')
    const input = { projectId, name, type: 'VM', flavor: 'docker', dockerImage: image, containerPort: 3000 }
    const created = await api('mutation Create($input:CreateServiceInput!){createService(input:$input){id}}', {input})
    preview = (await registry()).find(s => s.id === created.createService.id)
  }
  function checkPreview(service) {
    check(service && service.name === name && service.id !== productionId &&
      !service.envVars.length && service.containerPort === 3000 && /^af-web-review-[a-z0-9-]+$/.test(service.slug),
      'Missing or mismatched preview')
    const app = service.slug + '-app.alternatefutures.ai'
    const agent = service.slug + '-agent.alternatefutures.ai'
    check(service.hostnames.includes(app) && service.hostnames.every(h => h === app || h === agent),
      'Unsafe preview hostname')
  }
  checkPreview(preview)
  const host = preview.slug + '-app.alternatefutures.ai'
  const history = async serviceId => (await api('query History($serviceId:ID!){akashDeployments(serviceId:$serviceId){' + deploymentFields + '}}',{serviceId})).akashDeployments
  const verifyPolicy = d => {
    const expiry = Date.parse(d?.policy?.expiresAt)
    const now = Date.now()
    check(d?.policy?.maxBudgetUsd === previewPolicy.maxBudgetUsd &&
      d.policy.runtimeMinutes === previewPolicy.runtimeMinutes && expiry > now &&
      expiry <= now + previewPolicy.runtimeMinutes * 60000 + 60000, 'Missing, expired or unsafe preview spend or time limit')
  }
  async function guardNewPreview(d, deadline) {
    check(d.id && d.serviceId === preview.id && d.serviceId !== productionId, 'Unexpected preview target')
    try {
      verifyPolicy(d)
      if (deadline) check(Date.parse(d.policy.expiresAt) <= deadline, 'Preview retry exceeds original deadline')
    } catch (error) {
      // Only the new, isolated preview is ever eligible for emergency cleanup.
      await api('mutation Close($id:ID!){closeAkashDeployment(id:$id){id status}}', {id:d.id})
      throw error
    }
  }
  async function select(serviceId, dockerImage) {
    const { updateService } = await api('mutation Select($serviceId:ID!,$input:UpdateServiceInput!){updateService(serviceId:$serviceId,input:$input){id dockerImage}}',
      {serviceId,input:{dockerImage}})
    check(updateService.id === serviceId && updateService.dockerImage === dockerImage, 'Release selection failed')
  }
  async function verifyActive(id) {
    const slot = (await registry()).find(s => s.id === preview.id)
    checkPreview(slot)
    const active = (await history(preview.id)).find(d => d.id === id)
    check(slot.slug === preview.slug && slot.dockerImage === image &&
      slot.activeAkashDeployment?.id === id && slot.activeAkashDeployment.status === 'ACTIVE' &&
      slot.activeAkashDeployment.image === image && active?.serviceId === preview.id &&
      active.status === 'ACTIVE' && active.image === image, 'Preview changed or no longer active')
    verifyPolicy(active)
  }
  const deploy = async (service, policy) => {
    const input = { serviceId: service.id, ...(policy ? {policy} : {}) }
    const validation = await api('query Validate($input:DeployToAkashInput!){previewAkashDeployment(input:$input){valid issues{code}}}', {input})
    check(validation.previewAkashDeployment.valid, 'Deployment validation failed')
    const current = (await registry()).find(s => s.id === service.id)
    check(current?.dockerImage === image && current.activeAkashDeployment?.id === service.activeAkashDeployment?.id,
      'Target changed during validation')
    if (policy) checkPreview(current)
    else await verifyActive(receipt.deploymentId)
    // Never close the active website. Once a request is in flight a timeout is ambiguous.
    submitted = true
    const {deployToAkash: started} = await api('mutation Deploy($input:DeployToAkashInput!){deployToAkash(input:$input){' + deploymentFields + '}}', {input})
    check(started.serviceId === service.id, 'Unexpected deployment target')
    if (policy) await guardNewPreview(started)
    const deadline = policy ? Date.parse(started.policy.expiresAt) : null
    const chain = new Set([started.id])
    for (let attempt = 0; attempt < 90; ++attempt) {
      await wait(10000)
      const rows = await history(service.id)
      for (let pass = 0; pass < rows.length; pass++) {
        for (const d of rows) if (chain.has(d.parentDeploymentId)) chain.add(d.id)
      }
      const current = rows.filter(d => chain.has(d.id) && d.serviceId === service.id)
      if (policy) {
        for (const d of current) {
          if (!['CLOSED','FAILED','PERMANENTLY_FAILED'].includes(d.status)) await guardNewPreview(d, deadline)
        }
      }
      const ready = current.find(d => d.status === 'ACTIVE' && d.image === image)
      if (ready) {
        return ready
      }
      check(!current.some(d => d.status === 'PERMANENTLY_FAILED'), 'Release failed')
    }
    throw new Error('Timed out waiting for the exact image to become active')
  }
  let submitted = false
  const existing = await history(preview.id)
  let active = existing.find(d => d.status === 'ACTIVE' && d.id === preview.activeAkashDeployment?.id)
  if (active) {
    if (!promote && active.image.startsWith(imageRepo + '@sha256:') &&
        /^sha256:[a-f0-9]{64}$/.test(active.image.split('@')[1]) && active.image.split('@').length === 2) {
      // Rebuilding an identical tree can produce a different digest. Reuse the original.
      image = active.image
    }
    if (promote) check(receipt.serviceId === preview.id && receipt.deploymentId === active.id, 'Stale preview receipt')
    await verifyActive(active.id)
  } else {
    const renewable = env.AF_RENEW === 'true' && existing.every(d =>
      d.serviceId === preview.id && ['CLOSED','PERMANENTLY_FAILED'].includes(d.status))
    check(!promote && !preview.activeAkashDeployment && (!existing.length || renewable) &&
      env.AF_PREVIEWS_ENABLED === 'true', 'A live matching preview is required. No extra deployment was started.')
    if (preview.dockerImage !== image) await select(preview.id, image)
    active = await deploy(preview, previewPolicy)
  }
  async function verifyHost(domain) {
    for (let attempt = 1; ; attempt++) {
      try {
        await probe(domain, TREE)
        return
      } catch (error) {
        if (attempt >= 6) throw error
        await wait(5000)
      }
    }
  }
  await verifyHost(host)
  await verifyActive(active.id)
  if (!promote) {
    await onVerified?.({tree:TREE, imageDigest:image.split('@')[1], serviceId:preview.id, deploymentId:active.id})
    return 'https://' + host
  }
  if (live.activeAkashDeployment.image !== image) {
    const latest = (await registry()).find(s => s.id === productionId)
    check(latest?.dockerImage === live.dockerImage && latest.activeAkashDeployment?.id === live.activeAkashDeployment.id, 'Production changed during verification')
    await select(productionId, image)
    try {
      await deploy(live)
    } catch (error) {
      if (!submitted) {
        const current = (await registry()).find(s => s.id === productionId)
        if (current?.dockerImage === image && current.activeAkashDeployment?.id === live.activeAkashDeployment.id)
          await select(productionId, live.dockerImage)
      }
      throw error
    }
  }
  const published = (await registry()).find(s => s.id === productionId)
  check(published?.activeAkashDeployment?.status === 'ACTIVE' &&
    published.activeAkashDeployment.image === image, 'Unexpected active production image')
  for (const domain of productionHosts) await verifyHost(domain)
  return 'https://' + productionHosts[0]
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const env = {...process.env}
  const dir = join(env.RUNNER_TEMP, 'verified-preview')
  const path = join(dir, 'receipt.json')
  const receipt = env.MODE === 'promote' ? JSON.parse(readFileSync(path, 'utf8')) : undefined
  if (receipt) env.IMAGE_DIGEST = receipt.imageDigest
  const url = await release({env, receipt, onVerified(data) {
    mkdirSync(dir, {recursive:true})
    writeFileSync(path, JSON.stringify(data) + '\n', {flag:'wx'})
  }})
  console.log('Verified', url)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, '[Open the verified website](' + url + ')\n')
}
